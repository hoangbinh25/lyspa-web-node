import { redirect } from "next/navigation";
import SignUpForm from "@/components/signup-form";

export default async function SignUpPage() {
  // Check if user is already logged in
  const session = true;

  // If user is logged in, redirect to home page
  if (session) {
    redirect("/");
  }

  return <SignUpForm />;
}
