use laravel::axum::response::Response;
use worker::{Context, Env, HttpRequest, event};

#[event(fetch)]
async fn fetch(request: HttpRequest, env: Env, _: Context) -> worker::Result<Response> {
    let app = laravel_workers::vite_views!(crate::configure(), "../resources/views");
    laravel_workers::starter::fetch(app, request, env).await
}
