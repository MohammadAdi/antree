import SprintTwoPrototype from "./prototype/sprint-2/page";
import { QueueExperience } from "./queue-experience";

export default function Page() {
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "prototype/sprint-2") {
    return <SprintTwoPrototype />;
  }
  return <QueueExperience view="operator" />;
}
