import { publicQueueScope, type QueueSearchParams } from "../public-queue-scope";
import { QueueExperience } from "../queue-experience";

export default async function Page({ searchParams }: { searchParams: Promise<QueueSearchParams> }) {
  return <QueueExperience view="customer" scope={publicQueueScope(await searchParams)} />;
}
