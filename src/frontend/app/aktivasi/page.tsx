import { ActivateOperator } from "./activate-operator";

export default function Page() {
  return <ActivateOperator api={Boolean(process.env.ANTREE_STAFF_API_ORIGIN)} />;
}
