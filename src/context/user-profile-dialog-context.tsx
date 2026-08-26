/* eslint-disable react-refresh/only-export-components -- mirrors auth-context.tsx: exports both the Provider component and the useUserProfileDialog hook. */
import * as React from "react"

import { UserProfileDialog } from "@/components/profile/user-profile-dialog"

interface UserProfileDialogContextValue {
  openUserProfile: (userId: string) => void
}

const UserProfileDialogContext = React.createContext<
  UserProfileDialogContextValue | undefined
>(undefined)

/**
 * Mounted once (see routes/_authenticated.tsx) so any screen can open
 * another account's profile as a modal via openUserProfile(userId) instead
 * of navigating to a route — see UserProfileDialog for why.
 */
export function UserProfileDialogProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [openUserId, setOpenUserId] = React.useState<string | null>(null)

  const value = React.useMemo(
    () => ({ openUserProfile: setOpenUserId }),
    []
  )

  return (
    <UserProfileDialogContext.Provider value={value}>
      {children}
      <UserProfileDialog
        userId={openUserId}
        onOpenChange={(open) => {
          if (!open) setOpenUserId(null)
        }}
      />
    </UserProfileDialogContext.Provider>
  )
}

export function useUserProfileDialog(): UserProfileDialogContextValue {
  const ctx = React.useContext(UserProfileDialogContext)
  if (!ctx) {
    throw new Error(
      "useUserProfileDialog must be used within a UserProfileDialogProvider"
    )
  }
  return ctx
}
