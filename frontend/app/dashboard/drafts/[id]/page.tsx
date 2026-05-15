import { fetchDraft } from "@/lib/api";
import { DraftReviewClient } from "@/components/DraftReviewClient";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function DraftReviewPage({ params }: Props) {
  const { id } = await params;

  let draft;
  try {
    draft = await fetchDraft(id);
  } catch {
    notFound();
  }

  return <DraftReviewClient draft={draft} />;
}
