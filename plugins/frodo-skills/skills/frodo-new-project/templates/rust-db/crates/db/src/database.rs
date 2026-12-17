@@if sqlite
use std::{path::Path, str::FromStr};

use sqlx::{
    migrate::Migrator,
    sqlite::{SqliteConnectOptions, SqlitePool, SqlitePoolOptions},
};

/// A pool of connections to the database.
pub type Pool = SqlitePool;
@@end
@@if postgres
use std::time::Duration;

use sqlx::{
    migrate::Migrator,
    postgres::{PgPool, PgPoolOptions},
};

/// A pool of connections to the database.
pub type Pool = PgPool;
@@end

/// The migrations in `migrations/`, compiled in: `NNNN_what.sql`, applied in order, never edited
/// once committed (add a new one instead).
pub static MIGRATOR: Migrator = sqlx::migrate!("./migrations");

@@if sqlite
/// Opens the SQLite database at a URL (`sqlite://data/…`, created when missing; `sqlite::memory:` for
/// a database that lives as long as the pool) and applies the pending migrations.
///
/// # Errors
///
/// When the URL is not a SQLite one, the file cannot be opened, or a migration fails.
pub async fn open(url: &str) -> Result<Pool, sqlx::Error> {
    let options = SqliteConnectOptions::from_str(url)?.create_if_missing(true);
    // Each connection to `:memory:` is a database of its own, so an in-memory pool keeps one.
    let in_memory = options.get_filename() == Path::new(":memory:");
    let pool = SqlitePoolOptions::new()
        .max_connections(if in_memory { 1 } else { 8 })
        .connect_with(options)
        .await?;
    MIGRATOR.run(&pool).await?;
    Ok(pool)
}
@@end
@@if postgres
/// Connects to the Postgres database at a URL (`DATABASE_URL`) and applies the pending migrations.
///
/// # Errors
///
/// When the server cannot be reached within five seconds, refuses the credentials, or a migration
/// fails.
pub async fn open(url: &str) -> Result<Pool, sqlx::Error> {
    let pool = PgPoolOptions::new()
        .acquire_timeout(Duration::from_secs(5))
        .connect(url)
        .await?;
    MIGRATOR.run(&pool).await?;
    Ok(pool)
}
@@end
