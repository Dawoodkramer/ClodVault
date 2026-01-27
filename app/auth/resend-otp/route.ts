import { sendEmailOTP } from "@/lib/actions/user.actions";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return new Response(
        JSON.stringify({ success: false, error: "Email is required" }),
        { status: 400 }
      );
    }

    const accountId = await sendEmailOTP({ email });

    if (!accountId) {
      return new Response(
        JSON.stringify({ success: false, error: "Failed to resend OTP" }),
        { status: 500 }
      );
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (error) {
    console.error("Resend OTP error:", error);
    return new Response(
      JSON.stringify({ success: false, error: "Server error" }),
      { status: 500 }
    );
  }
}
