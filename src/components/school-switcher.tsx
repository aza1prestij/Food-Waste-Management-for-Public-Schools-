import { chooseSchool } from "@/server/actions";
import { SwapIcon } from "./icons";

/** Lets someone assigned to several schools switch. Hidden when there is only one. */
export function SchoolSwitcher({
  schools,
  currentId,
  next,
}: {
  schools: { id: string; name: string }[];
  currentId: string;
  next: string;
}) {
  if (schools.length < 2) return null;
  return (
    <details className="relative">
      <summary
        aria-label="Switch school"
        className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full border border-line bg-white"
      >
        <SwapIcon size={20} />
      </summary>
      <form
        action={chooseSchool}
        className="absolute right-0 z-10 mt-2 flex w-64 flex-col gap-2 rounded-xl border border-line bg-white p-3 shadow-lg"
      >
        <input type="hidden" name="next" value={next} />
        <label className="label" htmlFor="schoolId">
          School
        </label>
        <select id="schoolId" name="schoolId" defaultValue={currentId} className="input h-11">
          {schools.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button className="btn-sm">Switch</button>
      </form>
    </details>
  );
}
