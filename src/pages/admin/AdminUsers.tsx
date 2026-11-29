import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Search, SearchX, ShieldCheck, ShieldMinus, UserCog } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRows } from "@/components/shared/LoadingRows";
import { Input } from "@/components/ui/input";
import { StatTile } from "@/components/staff/StatTile";
import { DotLabel } from "@/components/staff/DotLabel";
import { PersonAvatar } from "@/components/staff/PersonAvatar";
import { ConfirmButton } from "@/components/staff/ConfirmButton";
import { friendlyDbError } from "@/components/admin/requestLogic";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { AppRole } from "@/lib/roles";

/** The database allows at most this many admins (enforce_max_admins trigger). */
const MAX_ADMINS = 2;

interface UserRow {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  roles: AppRole[];
}

const usersKey = ["admin-users"] as const;

function useUsers() {
  return useQuery({
    queryKey: usersKey,
    queryFn: async (): Promise<UserRow[]> => {
      const [{ data: profiles, error: profilesError }, { data: roles, error: rolesError }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, email, phone, avatar_url, created_at").order("created_at", { ascending: false }),
        supabase.from("user_roles").select("user_id, role"),
      ]);
      if (profilesError) throw profilesError;
      if (rolesError) throw rolesError;
      const byUser = new Map<string, AppRole[]>();
      for (const r of roles ?? []) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r.role]);
      return (profiles ?? []).map((p) => ({ ...p, roles: byUser.get(p.id) ?? [] }));
    },
  });
}

const isAdmin = (u: UserRow) => u.roles.includes("admin");
const isMechanic = (u: UserRow) => u.roles.includes("mechanic");

export default function AdminUsers() {
  const { user: me } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: users = [], isLoading, error, refetch } = useUsers();
  const [query, setQuery] = useState("");
  const [lastError, setLastError] = useState<string | null>(null);

  const adminCount = users.filter(isAdmin).length;
  const atCap = adminCount >= MAX_ADMINS;

  const onDone = (title: string, description: string) => {
    setLastError(null);
    queryClient.invalidateQueries({ queryKey: usersKey });
    toast({ title, description });
  };
  const onFail = (err: Error) => {
    const message = friendlyDbError(err.message);
    setLastError(message);
    queryClient.invalidateQueries({ queryKey: usersKey });
    toast({ title: "Role not changed", description: message, variant: "destructive" });
  };

  const promote = useMutation({
    mutationFn: async (u: UserRow) => {
      const { error } = await supabase.from("user_roles").insert({ user_id: u.id, role: "admin" });
      if (error) throw error;
      return u;
    },
    onSuccess: (u) => onDone("Admin added", `${u.full_name || "This user"} is now an admin.`),
    onError: onFail,
  });

  const demote = useMutation({
    mutationFn: async (u: UserRow) => {
      const { error } = await supabase.from("user_roles").delete().eq("user_id", u.id).eq("role", "admin");
      if (error) throw error;
      return u;
    },
    onSuccess: (u) => onDone("Admin removed", `${u.full_name || "This user"} is no longer an admin.`),
    onError: onFail,
  });

  const busy = promote.isPending || demote.isPending;
  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      users.filter((u) =>
        !q ? true : [u.full_name, u.email, u.phone, ...u.roles].filter(Boolean).join(" ").toLowerCase().includes(q),
      ),
    [users, q],
  );

  return (
    <AdminLayout>
      <PageHeader title="Users" description="Everyone with an account, and who is an admin." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Users" value={users.length} loading={isLoading} />
        <StatTile
          label="Admins"
          value={`${adminCount}/${MAX_ADMINS}`}
          hint={atCap ? "Limit reached" : `${MAX_ADMINS - adminCount} free`}
          loading={isLoading}
        />
        <StatTile label="Mechanics" value={users.filter(isMechanic).length} loading={isLoading} />
        <StatTile
          label="Clients"
          value={users.filter((u) => !isAdmin(u) && !isMechanic(u)).length}
          loading={isLoading}
        />
      </div>

      {lastError && (
        <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
          {lastError}
        </p>
      )}

      <div className="relative mt-6">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          aria-label="Search users"
          placeholder="Search name, email, phone or role"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="mt-4">
        {isLoading ? (
          <LoadingRows rows={6} withAvatar />
        ) : error ? (
          <ErrorState title="Could not load users" error={error} onRetry={() => refetch()} />
        ) : users.length === 0 ? (
          <EmptyState icon={UserCog} title="No users yet" />
        ) : filtered.length === 0 ? (
          <EmptyState icon={SearchX} title="No users match" description="Try another name, email or role." />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {filtered.map((u) => {
              const self = u.id === me?.id;
              return (
                <li key={u.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <PersonAvatar name={u.full_name} url={u.avatar_url} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {u.full_name || "No name"}
                        {self && <span className="ml-1 font-normal text-muted-foreground">(you)</span>}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {[u.email, u.phone].filter(Boolean).join(" · ") || "No contact details"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 md:w-56 md:shrink-0">
                    {isAdmin(u) && <DotLabel tone="primary">Admin</DotLabel>}
                    {isMechanic(u) && <DotLabel tone="info">Mechanic</DotLabel>}
                    {!isAdmin(u) && !isMechanic(u) && <DotLabel tone="muted">Client</DotLabel>}
                    <span className="text-xs text-muted-foreground md:hidden">
                      Joined {format(new Date(u.created_at), "d MMM yyyy")}
                    </span>
                  </div>

                  <span className="hidden w-28 shrink-0 text-sm text-muted-foreground md:block">
                    {format(new Date(u.created_at), "d MMM yyyy")}
                  </span>

                  <div className="md:w-40 md:shrink-0 md:text-right">
                    {isAdmin(u) && self ? (
                      <span className="text-xs text-muted-foreground">You cannot remove yourself</span>
                    ) : isAdmin(u) ? (
                      <ConfirmButton
                        title={`Remove ${u.full_name || "this user"} as admin?`}
                        description="They keep their account and any other role, but lose access to the admin pages."
                        confirmLabel="Remove admin"
                        destructive
                        disabled={busy}
                        onConfirm={() => demote.mutateAsync(u).then(() => true, () => false)}
                        buttonProps={{
                          variant: "outline",
                          size: "sm",
                          className: "w-full md:w-auto",
                        }}
                      >
                        <ShieldMinus aria-hidden />
                        Remove admin
                      </ConfirmButton>
                    ) : (
                      <ConfirmButton
                        title={`Make ${u.full_name || "this user"} an admin?`}
                        description={`Admins can see every request, client and payment. ${adminCount} of ${MAX_ADMINS} admin places are in use.`}
                        confirmLabel="Make admin"
                        disabled={atCap || busy}
                        onConfirm={() => promote.mutateAsync(u).then(() => true, () => false)}
                        buttonProps={{
                          variant: "outline",
                          size: "sm",
                          className: "w-full md:w-auto",
                          title: atCap ? `Only ${MAX_ADMINS} admins are allowed. Remove one first.` : undefined,
                        }}
                      >
                        <ShieldCheck aria-hidden />
                        Make admin
                      </ConfirmButton>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {atCap && !isLoading && (
        <p className="mt-3 text-sm text-muted-foreground">
          Only {MAX_ADMINS} admins are allowed. Remove an admin before you add another.
        </p>
      )}
    </AdminLayout>
  );
}
