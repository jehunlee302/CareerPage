use axum::http::HeaderValue;
use sqlx::postgres::{PgConnectOptions, PgSslMode};

pub struct Settings {
    pub port: u16,
    pub db: PgConnectOptions,
    pub allowed_origin: HeaderValue,
}

impl Settings {
    pub fn from_env() -> Result<Self, String> {
        Self::load(|k| std::env::var(k).ok())
    }

    fn load(get: impl Fn(&str) -> Option<String>) -> Result<Self, String> {
        let need = |k: &str| {
            get(k)
                .filter(|v| !v.trim().is_empty())
                .ok_or(format!("{k} is not set"))
        };
        let port = get("PORT")
            .filter(|p| !p.trim().is_empty())
            .map_or(Ok(8080), |p| {
                p.parse().map_err(|_| "PORT is not a port".to_string())
            })?;
        let url = need("DATABASE_URL")?;
        let db: PgConnectOptions = url
            .parse()
            .map_err(|_| "DATABASE_URL does not parse".to_string())?;
        let local = matches!(db.get_host(), "localhost" | "127.0.0.1" | "::1" | "[::1]");
        let tls = matches!(
            db.get_ssl_mode(),
            PgSslMode::Require | PgSslMode::VerifyCa | PgSslMode::VerifyFull
        );
        if !local && !tls {
            return Err("DATABASE_URL needs sslmode=require, verify-ca or verify-full".into());
        }
        let allowed_origin = need("ALLOWED_ORIGIN")?
            .parse()
            .map_err(|_| "ALLOWED_ORIGIN is not a header value".to_string())?;
        Ok(Self {
            port,
            db,
            allowed_origin,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::Settings;

    type Env = &'static [(&'static str, &'static str)];

    #[test]
    fn refuses_bad_settings() {
        const DB: &str = "postgres://u:p@db.example.test/app?sslmode=require";
        let cases: [(&str, Env, bool); 8] = [
            (
                "tls word in another parameter",
                &[
                    (
                        "DATABASE_URL",
                        "postgres://u:p@db.example.test/app?sslmode=disable&application_name=sslmode=require",
                    ),
                    ("ALLOWED_ORIGIN", "https://site.test"),
                ],
                false,
            ),
            (
                "valid",
                &[
                    ("DATABASE_URL", DB),
                    ("ALLOWED_ORIGIN", "https://site.test"),
                ],
                true,
            ),
            (
                "local without tls",
                &[
                    ("DATABASE_URL", "postgres://u:p@127.0.0.1/app"),
                    ("ALLOWED_ORIGIN", "https://site.test"),
                ],
                true,
            ),
            (
                "remote without tls",
                &[
                    ("DATABASE_URL", "postgres://u:p@db.example.test/app"),
                    ("ALLOWED_ORIGIN", "https://site.test"),
                ],
                false,
            ),
            (
                "no database",
                &[("ALLOWED_ORIGIN", "https://site.test")],
                false,
            ),
            (
                "empty origin",
                &[("DATABASE_URL", DB), ("ALLOWED_ORIGIN", " ")],
                false,
            ),
            (
                "origin with newline",
                &[("DATABASE_URL", DB), ("ALLOWED_ORIGIN", "https://a\n")],
                false,
            ),
            (
                "bad port",
                &[
                    ("DATABASE_URL", DB),
                    ("ALLOWED_ORIGIN", "https://site.test"),
                    ("PORT", "x"),
                ],
                false,
            ),
        ];
        for (name, env, ok) in cases {
            let got = Settings::load(|k| {
                env.iter()
                    .find(|(n, _)| *n == k)
                    .map(|(_, v)| v.to_string())
            });
            assert_eq!(got.is_ok(), ok, "{name}");
        }
    }
}
