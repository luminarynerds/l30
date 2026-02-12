import { Loader2 } from "lucide-react"
import type { PatronDetail } from "../types"

interface PatronProfileTabProps {
  patron: PatronDetail
  isLoadingFamily: boolean
  familyData: any
}

export function PatronProfileTab({ patron, isLoadingFamily, familyData }: PatronProfileTabProps) {
  return (
    <div className="space-y-6">
      <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl p-6">
        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          Profile Information
        </h3>
        <div className="space-y-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          <p>
            <span className="font-medium">Name:</span> {patron.first_name} {patron.last_name}
          </p>
          <p>
            <span className="font-medium">Email:</span> {patron.email}
          </p>
          {patron.phone && (
            <p>
              <span className="font-medium">Phone:</span> {patron.phone}
            </p>
          )}
          {patron.address && (
            <p>
              <span className="font-medium">Address:</span> {patron.address}
            </p>
          )}
          {patron.library_card && (
            <p>
              <span className="font-medium">Library Card:</span> {patron.library_card}
            </p>
          )}
        </div>
      </div>

      {isLoadingFamily ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
        </div>
      ) : familyData && familyData.linked_accounts?.length > 0 ? (
        <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-xl p-6">
          <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Linked Accounts</h4>
          <div className="space-y-2">
            {familyData.linked_accounts.map((account: any) => (
              <div key={account.id} className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                {account.first_name} {account.last_name} ({account.relationship})
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
