import { recordPostView } from "@/lib/server/posts";

type ViewRouteContext = { params: Promise<{ slug: string }> };

export async function POST(_request: Request, { params }: ViewRouteContext) {
  const { slug } = await params;
  const recorded = await recordPostView(slug);

  return new Response(null, { status: recorded ? 204 : 404 });
}
