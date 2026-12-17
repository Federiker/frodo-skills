@@if sqlite
use crate::{Greeting, add_greeting, list_greetings, open};

#[tokio::test]
async fn stores_greetings_and_lists_them_oldest_first() {
    let pool = open("sqlite::memory:").await.unwrap();
    let ada = add_greeting(&pool, "Ada").await.unwrap();
    add_greeting(&pool, "Grace").await.unwrap();
    assert_eq!(ada, Greeting { id: 1, name: "Ada".into() });
    let names: Vec<_> = list_greetings(&pool).await.unwrap().into_iter().map(|greeting| greeting.name).collect();
    assert_eq!(names, ["Ada", "Grace"]);
}

#[tokio::test]
async fn lists_nothing_in_a_new_database() {
    let pool = open("sqlite::memory:").await.unwrap();
    assert_eq!(list_greetings(&pool).await.unwrap(), Vec::<Greeting>::new());
}

#[tokio::test]
async fn refuses_a_url_that_is_not_sqlite() {
    assert!(open("postgres://localhost/nothing").await.is_err());
}
@@end
@@if postgres
use sqlx::PgPool;

use crate::{Greeting, add_greeting, list_greetings, open};

// `#[sqlx::test]` gives each test a fresh database on DATABASE_URL's server, with the migrations
// applied, and drops it afterwards; `mise run rust:test` starts the embedded Postgres when needed.
#[sqlx::test(migrator = "crate::MIGRATOR")]
async fn stores_greetings_and_lists_them_oldest_first(pool: PgPool) {
    let ada = add_greeting(&pool, "Ada").await.unwrap();
    add_greeting(&pool, "Grace").await.unwrap();
    assert_eq!(ada, Greeting { id: 1, name: "Ada".into() });
    let names: Vec<_> = list_greetings(&pool).await.unwrap().into_iter().map(|greeting| greeting.name).collect();
    assert_eq!(names, ["Ada", "Grace"]);
}

#[sqlx::test(migrator = "crate::MIGRATOR")]
async fn lists_nothing_in_a_new_database(pool: PgPool) {
    assert_eq!(list_greetings(&pool).await.unwrap(), Vec::<Greeting>::new());
}

#[tokio::test]
async fn reports_a_server_that_is_not_there() {
    assert!(open("postgres://nobody@127.0.0.1:1/nothing").await.is_err());
}
@@end
