import { OperatorAccess } from "./operator-access";

export default function Page() {
  return <OperatorAccess api={Boolean(process.env.ANTREE_STAFF_API_ORIGIN)} />;
}
