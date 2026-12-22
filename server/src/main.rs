mod settings;

use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use axum::Router;
use axum::body::{Body, to_bytes};
use axum::extract::{Request, State};
use axum::http::{HeaderMap, HeaderValue, Method, StatusCode, header};
use axum::response::Response;
use serde_json::{Value, json};
use sqlx::PgPool;
use sqlx::postgres::PgPoolOptions;

const MAX_BODY: usize = 512;
const MAX_PATH_UTF16: usize = 200;
const MAX_DWELL_MS: f64 = 86_400_000.0;
// ponytail: per-process cap on stored rows, not DoS protection; per-client limit needs the IP
const MAX_POINTS_PER_MIN: u32 = 600;

#[derive(Clone)]
struct App {
    db: PgPool,
    cors: HeaderMap,
    window: Arc<Mutex<(Instant, u32)>>,
}

#[tokio::main]
async fn main() {
    let s = settings::Settings::from_env().unwrap_or_else(|e| {
        log("error", "bad_settings", &e);
        std::process::exit(1)
    });
    let db = PgPoolOptions::new()
        .max_connections(5)
        .acquire_timeout(Duration::from_secs(3))
        .connect_lazy_with(s.db);
    let listener = tokio::net::TcpListener::bind(("0.0.0.0", s.port))
        .await
        .expect("bind PORT");
    log("info", "start", &format!("listening on {}", s.port));
    axum::serve(listener, router(db, s.allowed_origin))
        .with_graceful_shutdown(shutdown())
        .await
        .expect("serve");
}

// PID 1 in a container ignores SIGTERM without this
async fn shutdown() {
    #[cfg(unix)]
    tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        .expect("SIGTERM handler")
        .recv()
        .await;
    #[cfg(not(unix))]
    let _ = tokio::signal::ctrl_c().await;
}

fn router(db: PgPool, origin: HeaderValue) -> Router {
    let mut cors = HeaderMap::new();
    cors.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, origin);
    cors.insert(
        header::ACCESS_CONTROL_ALLOW_METHODS,
        HeaderValue::from_static("POST, OPTIONS"),
    );
    cors.insert(
        header::ACCESS_CONTROL_ALLOW_HEADERS,
        HeaderValue::from_static("Content-Type"),
    );
    cors.insert(
        header::ACCESS_CONTROL_MAX_AGE,
        HeaderValue::from_static("86400"),
    );
    let window = Arc::new(Mutex::new((Instant::now(), 0)));
    Router::new()
        .fallback(collect)
        .with_state(App { db, cors, window })
}

async fn collect(State(app): State<App>, req: Request) -> Response {
    let mut res = Response::new(Body::empty());
    *res.status_mut() = handle(&app, req).await;
    *res.headers_mut() = app.cors.clone();
    res
}

async fn handle(app: &App, req: Request) -> StatusCode {
    match *req.method() {
        Method::OPTIONS => return StatusCode::NO_CONTENT,
        Method::POST => {}
        _ => return StatusCode::METHOD_NOT_ALLOWED,
    }
    // any read error, mostly over the cap
    let Ok(body) = to_bytes(req.into_body(), MAX_BODY).await else {
        return StatusCode::PAYLOAD_TOO_LARGE;
    };
    let Ok(json) = serde_json::from_slice::<Value>(&body) else {
        return StatusCode::BAD_REQUEST;
    };
    if !take_slot(&app.window) {
        return StatusCode::TOO_MANY_REQUESTS;
    }
    let (path, dwell_ms, scroll_pct) = point(&json);
    let insert = sqlx::query!(
        "INSERT INTO dwell (path, dwell_ms, scroll_pct) VALUES ($1, $2, $3)",
        path,
        dwell_ms,
        scroll_pct
    );
    if let Err(e) = insert.execute(&app.db).await {
        log("error", "db_write", &e.to_string());
    }
    StatusCode::NO_CONTENT
}

fn take_slot(window: &Mutex<(Instant, u32)>) -> bool {
    let mut w = window.lock().unwrap_or_else(|p| p.into_inner());
    if w.0.elapsed() >= Duration::from_secs(60) {
        *w = (Instant::now(), 0);
    }
    w.1 += 1;
    w.1 <= MAX_POINTS_PER_MIN
}

fn point(json: &Value) -> (String, f64, f64) {
    let mut units = 0;
    let path = match json.get("path").and_then(Value::as_str) {
        // cut like JS slice, never splitting a pair; Postgres text rejects NUL
        Some(p) => p
            .chars()
            .filter(|c| *c != '\0')
            .take_while(|c| {
                units += c.len_utf16();
                units <= MAX_PATH_UTF16
            })
            .collect(),
        None => "/".into(),
    };
    (
        path,
        clamp(json.get("dwell_ms"), MAX_DWELL_MS),
        clamp(json.get("scroll_pct"), 100.0),
    )
}

fn clamp(v: Option<&Value>, hi: f64) -> f64 {
    v.and_then(Value::as_f64).map_or(0.0, |n| n.clamp(0.0, hi))
}

fn log(level: &str, event: &str, msg: &str) {
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_secs());
    println!(
        "{}",
        json!({"ts": ts, "level": level, "source": "collector", "event": event, "msg": msg})
    );
}

#[cfg(test)]
mod tests {
    use super::*;
    use tower::ServiceExt;

    const ORIGIN: &str = "https://site.test";

    type Row = (String, f64, f64);
    // name, method, body, chunked, status, stored row
    type Case = (&'static str, &'static str, String, bool, u16, Option<Row>);

    fn row(path: &str, dwell_ms: f64, scroll_pct: f64) -> Option<Row> {
        Some((path.into(), dwell_ms, scroll_pct))
    }

    async fn send(app: &Router, method: &str, body: Body, length: Option<usize>) -> Response {
        let mut req = Request::builder().method(method).uri("/any/path");
        if let Some(n) = length {
            req = req.header(header::CONTENT_LENGTH, n);
        }
        app.clone().oneshot(req.body(body).unwrap()).await.unwrap()
    }

    async fn drain(pool: &PgPool) -> Vec<Row> {
        let rows = sqlx::query_as::<_, Row>("SELECT path, dwell_ms, scroll_pct FROM dwell")
            .fetch_all(pool)
            .await
            .unwrap();
        sqlx::query("DELETE FROM dwell")
            .execute(pool)
            .await
            .unwrap();
        rows
    }

    #[sqlx::test]
    async fn collector_contract(pool: PgPool) {
        let app = router(pool.clone(), HeaderValue::from_static(ORIGIN));
        let pad = |n: usize| format!(r#"{{"path":"/","pad":"{}"}}"#, "x".repeat(n - 21));
        let emoji = "😀".repeat(120);
        let long = format!(r#"{{"path":"/{}"}}"#, "a".repeat(249));
        let split = format!(r#"{{"path":"a{emoji}"}}"#);
        let kor = format!(r#"{{"path":"{}"}}"#, "가".repeat(160));
        let cases: Vec<Case> = vec![
            ("preflight", "OPTIONS", String::new(), false, 204, None),
            ("GET", "GET", String::new(), false, 405, None),
            ("PUT", "PUT", r#"{"path":"/x"}"#.into(), false, 405, None),
            (
                "valid",
                "POST",
                r#"{"path":"/ko","dwell_ms":1234,"scroll_pct":55}"#.into(),
                false,
                204,
                row("/ko", 1234.0, 55.0),
            ),
            (
                "fraction",
                "POST",
                r#"{"dwell_ms":12.5,"scroll_pct":33.3}"#.into(),
                false,
                204,
                row("/", 12.5, 33.3),
            ),
            (
                "512 bytes",
                "POST",
                pad(512),
                false,
                204,
                row("/", 0.0, 0.0),
            ),
            ("513 bytes", "POST", pad(513), false, 413, None),
            ("chunked 600", "POST", pad(600), true, 413, None),
            ("empty", "POST", String::new(), false, 400, None),
            ("not JSON", "POST", "hello".into(), false, 400, None),
            (
                "1e400",
                "POST",
                r#"{"dwell_ms":1e400}"#.into(),
                false,
                400,
                None,
            ),
            (
                "null",
                "POST",
                "null".into(),
                false,
                204,
                row("/", 0.0, 0.0),
            ),
            ("array", "POST", "[]".into(), false, 204, row("/", 0.0, 0.0)),
            (
                "wrong types",
                "POST",
                r#"{"path":1,"dwell_ms":"5","scroll_pct":true}"#.into(),
                false,
                204,
                row("/", 0.0, 0.0),
            ),
            (
                "clamped",
                "POST",
                r#"{"dwell_ms":-5,"scroll_pct":250}"#.into(),
                false,
                204,
                row("/", 0.0, 100.0),
            ),
            (
                "24h cap",
                "POST",
                r#"{"dwell_ms":99999999999}"#.into(),
                false,
                204,
                row("/", MAX_DWELL_MS, 0.0),
            ),
            (
                "path 250",
                "POST",
                long,
                false,
                204,
                row(&format!("/{}", "a".repeat(199)), 0.0, 0.0),
            ),
            (
                "korean 160",
                "POST",
                kor,
                false,
                204,
                row(&"가".repeat(160), 0.0, 0.0),
            ),
            (
                "emoji 240 units",
                "POST",
                format!(r#"{{"path":"{emoji}"}}"#),
                false,
                204,
                row(&"😀".repeat(100), 0.0, 0.0),
            ),
            (
                "pair at unit 200",
                "POST",
                split,
                false,
                204,
                row(&format!("a{}", "😀".repeat(99)), 0.0, 0.0),
            ),
            (
                "NUL dropped",
                "POST",
                r#"{"path":"/a\u0000b"}"#.into(),
                false,
                204,
                row("/ab", 0.0, 0.0),
            ),
        ];
        let mut stored = 0;
        for (name, method, body, chunked, status, want) in cases {
            let res = if chunked {
                let chunks =
                    futures_util::stream::iter([Ok::<_, std::io::Error>(body.into_bytes())]);
                send(&app, method, Body::from_stream(chunks), None).await
            } else {
                let n = body.len();
                send(
                    &app,
                    method,
                    Body::from(body),
                    (method != "GET" && method != "OPTIONS").then_some(n),
                )
                .await
            };
            assert_eq!(res.status().as_u16(), status, "{name}");
            assert_eq!(
                res.headers()[header::ACCESS_CONTROL_ALLOW_ORIGIN],
                ORIGIN,
                "{name}"
            );
            assert_eq!(
                res.headers()[header::ACCESS_CONTROL_ALLOW_METHODS],
                "POST, OPTIONS",
                "{name}"
            );
            let rows = drain(&pool).await;
            assert_eq!(rows, want.into_iter().collect::<Vec<_>>(), "{name}");
            stored += rows.len() as u32;
        }

        let beacon = r#"{"path":"/","dwell_ms":1,"scroll_pct":1}"#;
        for _ in stored..MAX_POINTS_PER_MIN {
            assert_eq!(
                send(&app, "POST", Body::from(beacon), None).await.status(),
                204
            );
        }
        assert_eq!(
            send(&app, "POST", Body::from(beacon), None).await.status(),
            429
        );
        assert_eq!(drain(&pool).await.len() as u32, MAX_POINTS_PER_MIN - stored);
    }
}
