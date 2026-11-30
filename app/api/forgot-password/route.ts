import { NextResponse } from "next/server";

const GONE_BODY = {
  success: false,
  message:
    "Reset PIN tidak digunakan lagi karena login hanya melalui akun Gmail.",
};

export async function POST() {
  const response = NextResponse.json(GONE_BODY, { status: 410 });
  response.cookies.set("dna_vault", "", {
    path: "/",
    maxAge: 0,
  });
  return response;
}
