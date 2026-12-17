import { EvidenceScreen } from "@/components/screens/EvidenceScreen";
import { staticEvidenceIds } from "@/lib/evidence";
import { computeModel } from "@/lib/model";

export function generateStaticParams() {
  return staticEvidenceIds(computeModel()).map((recordId) => ({ recordId }));
}

export default async function Page({ params }: { params: Promise<{ recordId: string }> }) {
  const { recordId } = await params;
  return <EvidenceScreen recordId={recordId} />;
}
