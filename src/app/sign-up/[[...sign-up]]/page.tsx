import AuthCard from "@/components/generic/auth/auth-card";

export default function SignUpPage() {
  return (
    <div className="h-[100dvh] sm:h-auto sm:min-h-[100dvh] w-full bg-white dark:bg-zinc-950 sm:bg-slate-50/70 flex flex-col sm:items-center sm:justify-center p-0 sm:p-6 overflow-hidden sm:overflow-visible">
      <AuthCard initialMode="signup" />
    </div>
  );
}
