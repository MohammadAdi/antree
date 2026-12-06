import SprintTwoPrototype from "./prototype/sprint-2/page";
import SprintThreePrototype from "./prototype/sprint-3/page";
import { QueueExperience } from "./queue-experience";

export default function Page() {
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "prototype/sprint-2") {
    return <SprintTwoPrototype />;
  }
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "prototype/sprint-3") {
    return <SprintThreePrototype />;
  }
  return <QueueExperience view="operator" />;
}
