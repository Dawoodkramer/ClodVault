import { verifySecret } from "@/lib/actions/user.actions";

export async function POST(req: Request) {
  try {
    const { userId, secret } = await req.json();

    if (!userId || !secret) {
      return new Response(
        JSON.stringify({ success: false, error: "userId and secret are required" }),
        { status: 400 }
      );
    }

    const result = await verifySecret({ userId, secret });

    if (result?.success) {
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }

    return new Response(
      JSON.stringify({ success: false, error: "Invalid OTP" }),
      { status: 401 }
    );
  } catch (error) {
    console.error("OTP verification error:", error);
    return new Response(
      JSON.stringify({ success: false, error: "Server error" }),
      { status: 500 }
    );
  }
}
