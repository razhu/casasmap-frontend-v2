import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ shortCode: string }> },
) {
  const { shortCode } = await params;
  const graphqlUrl =
    process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3001/graphql";
  const backendBase = graphqlUrl.replace("/graphql", "");
  return NextResponse.redirect(`${backendBase}/p/${shortCode}`);
}
