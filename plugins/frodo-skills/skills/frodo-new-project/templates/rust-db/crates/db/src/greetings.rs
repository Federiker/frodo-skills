use crate::Pool;

/// One stored greeting: the scaffold's sample, to be replaced by the project's own data.
#[derive(Debug, Clone, PartialEq, Eq, sqlx::FromRow)]
pub struct Greeting {
    pub id: i64,
    pub name: String,
}

/// Stores a greeting for a name and returns it as saved.
///
/// # Errors
///
/// When the database cannot be reached or refuses the row.
pub async fn add_greeting(pool: &Pool, name: &str) -> Result<Greeting, sqlx::Error> {
    sqlx::query_as("INSERT INTO greetings (name) VALUES ($1) RETURNING id, name")
        .bind(name)
        .fetch_one(pool)
        .await
}

/// Every stored greeting, oldest first.
///
/// # Errors
///
/// When the database cannot be reached.
pub async fn list_greetings(pool: &Pool) -> Result<Vec<Greeting>, sqlx::Error> {
    sqlx::query_as("SELECT id, name FROM greetings ORDER BY id")
        .fetch_all(pool)
        .await
}
