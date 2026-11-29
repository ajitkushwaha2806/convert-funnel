import Image from "next/image";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white p-2 shadow-sm ring-1 ring-slate-200 dark:ring-slate-800">
          <Image
            src="/logo.png"
            alt="Leadio Logo"
            width={56}
            height={56}
            className="h-full w-full object-contain"
            priority
          />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Welcome to Leadio CRM
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Restaurant Agency Growth & Conversion Pipeline
        </p>
      </div>
      <SignIn />
    </div>
  );
}

