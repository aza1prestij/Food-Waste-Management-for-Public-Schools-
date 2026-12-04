import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/forms";
import { InfoIcon, ScaleIcon } from "@/components/icons";
import { getSession } from "@/server/auth";
import { param } from "@/server/context";

export const metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const sp = await searchParams;
  if (await getSession()) redirect("/");
  const noAccess = param(sp.error) === "no-access";

  return (
    <div className="flex min-h-dvh justify-center bg-frame sm:py-6">
      <main className="flex min-h-dvh w-full max-w-[430px] flex-col bg-canvas px-6 pt-14 pb-8 sm:min-h-[calc(100dvh-3rem)] sm:rounded-3xl">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-[10px] bg-brand text-white">
            <ScaleIcon size={20} />
          </span>
          <span className="font-display text-lg font-semibold">Sisa Kantin</span>
        </div>
        <div className="mt-16">
          <h1 className="font-display text-3xl leading-tight font-semibold">Measure canteen food waste in under a minute.</h1>
          <p className="mt-3.5 text-[15px] leading-relaxed text-muted-2">
            Pilot access is by invitation. Enter the email your programme lead invited.
          </p>
        </div>
        <div className="mt-9">
          <SignInForm
            initialError={
              noAccess ? "That account isn't invited to the pilot yet. Ask your PPD programme lead to add you." : undefined
            }
          />
        </div>
        <div className="mt-5 flex items-start gap-3 rounded-xl bg-brand-soft px-4 py-3.5 text-sm text-brand-ink">
          <InfoIcon size={18} className="mt-0.5 flex-none" />
          <span>No invite yet? Ask your PPD programme lead to add you.</span>
        </div>
        <div className="flex-1" />
        <footer className="border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
          We store staff emails only. No student data. <Link href="/sop">How weighing works</Link>
        </footer>
      </main>
    </div>
  );
}
