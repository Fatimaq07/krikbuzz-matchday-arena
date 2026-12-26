import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { getMyAccount, updateMyName } from "@/lib/account.functions";
import { Badge, metadata, PageHeading, Panel } from "@/components/cricket";
const accountOptions = () =>
  queryOptions({ queryKey: ["my-account"], queryFn: () => getMyAccount() });
export const Route = createFileRoute("/_authenticated/account")({
  head: () => metadata("Your profile", "Manage your private Krikbuzz Live profile."),
  loader: ({ context }) => context.queryClient.ensureQueryData(accountOptions()),
  pendingComponent: () => (
    <div className="page-content" role="status">
      Loading your profile…
    </div>
  ),
  errorComponent: ({ reset }) => (
    <div className="page-content">
      <h1>Unable to load your profile</h1>
      <button className="button" onClick={reset}>
        Try again
      </button>
    </div>
  ),
  notFoundComponent: () => <div className="page-content">Profile not found.</div>,
  component: Account,
});
function Account() {
  const { data } = useSuspenseQuery(accountOptions());
  const queryClient = useQueryClient();
  const update = useServerFn(updateMyName);
  const mutation = useMutation({
    mutationFn: update,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["my-account"] });
      void queryClient.invalidateQueries({ queryKey: ["identity"] });
    },
  });
  return (
    <div className="page-content">
      <PageHeading
        title="Your cricket identity."
        text="Your information is visible only to you."
        eyebrow="YOUR PROFILE"
      />
      <Panel className="auth-container">
        <div className="content-pad">
          <Badge>{data.role.toUpperCase()}</Badge>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              mutation.mutate({ data: { name: String(form.get("name") ?? "") } });
            }}
          >
            <div className="field section-space">
              <label htmlFor="profile-name">Full name</label>
              <input
                id="profile-name"
                name="name"
                defaultValue={data.name}
                required
                maxLength={100}
              />
            </div>
            <div className="field">
              <label htmlFor="profile-email">Email</label>
              <input id="profile-email" value={data.email} readOnly />
            </div>
            <p className="auth-disclaimer">
              Your permissions and email cannot be changed through profile updates.
            </p>
            <button className="button primary full section-space" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save name"}
            </button>
            {mutation.isSuccess && (
              <p className="form-status" role="status">
                Your name has been updated.
              </p>
            )}
            {mutation.isError && (
              <p className="form-status" role="alert">
                {mutation.error.message}
              </p>
            )}
          </form>
        </div>
      </Panel>
    </div>
  );
}
