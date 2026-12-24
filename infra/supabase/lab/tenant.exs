# Registers the lab's database with the pooler, the way Supabase registers a project.
{:ok, _} = Application.ensure_all_started(:supavisor)

{:ok, version} =
  case Supavisor.Repo.query!("select version()") do
    %{rows: [[ver]]} -> Supavisor.Helpers.parse_pg_version(ver)
    _ -> nil
  end

params = %{
  "external_id" => "lab",
  "db_host" => "db",
  "db_port" => 5432,
  "db_database" => "postgres",
  "require_user" => false,
  "auth_query" => "SELECT * FROM pgbouncer.get_auth($1)",
  "default_max_clients" => 200,
  "default_pool_size" => 15,
  "default_parameter_status" => %{"server_version" => version},
  "users" => [
    %{"db_user" => "pgbouncer", "db_password" => "lab", "mode_type" => "transaction", "pool_size" => 15, "is_manager" => true}
  ]
}

if !Supavisor.Tenants.get_tenant_by_external_id(params["external_id"]) do
  {:ok, _} = Supavisor.Tenants.create_tenant(params)
end
