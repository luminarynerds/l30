import { redirect } from "next/navigation";

export default function StaffUsersRedirectPage() {
  redirect("/admin/users");
}

