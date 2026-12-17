import { LegislatorProfileView, generateLegislatorMetadata } from "@/components/LegislatorProfileView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return generateLegislatorMetadata(slug, "SENADO");
}

export default async function SenatorProfilePage({ params }: Props) {
  const { slug } = await params;
  return <LegislatorProfileView slug={slug} chamber="SENADO" />;
}
