import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth.config";
import TimelineLoadingView from "./TimelineLoadingView";
import TimelinePageContent from "./TimelinePageContent";

type TimelinePageProps = {
  searchParams?: Promise<{ label?: string }>;
};

export default async function TimelinePage({ searchParams }: TimelinePageProps = {}) {
  const params = (await searchParams) ?? {};
  const session = await getServerSession(authOptions);
  const authToken = session?.accessToken ?? "";

  if (!authToken) {
    redirect("/auth/signin");
  }

  return (
    <Suspense fallback={<TimelineLoadingView />}>
      <TimelinePageContent authToken={authToken} initialLabel={params.label ?? null} />
    </Suspense>
  );
}
