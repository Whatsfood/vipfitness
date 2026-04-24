import { redirect } from "next/navigation";

import { ChatScreen } from "@/components/dashboard/chat-screen";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardChatPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();

  if (!profile) {
    redirect("/onboarding");
  }

  return <ChatScreen />;
}
