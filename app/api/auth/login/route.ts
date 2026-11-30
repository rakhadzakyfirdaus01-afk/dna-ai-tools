import { NextResponse } from "next/server";

const GONE_BODY = {
  success: false,
  message: "Login hanya tersedia menggunakan akun Gmail (Google).",
};

export async function POST() {
  const response = NextResponse.json(GONE_BODY, { status: 410 });
  response.cookies.set("dna_vault", "", {
    path: "/",
    maxAge: 0,
  });
  return response;
}
