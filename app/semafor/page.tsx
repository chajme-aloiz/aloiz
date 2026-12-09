// Stará adresa /semafor: správa je teď na /admin.
import { redirect } from "next/navigation";

export default function Semafor() {
  redirect("/admin");
}
