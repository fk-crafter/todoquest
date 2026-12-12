import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  Check,
  Copy,
  Loader2,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import toast from 'react-hot-toast'
import FriendProfileModal from '@/components/friends/FriendProfileModal'
import Sidebar from '@/components/Sidebar'
import { useSession } from '@/lib/auth'
import { useTranslations } from '@/lib/i18n'
import { BACKEND_URL } from '@/lib/utils'

interface FriendSummary {
  id: string
  name?: string | null
  userTag?: string | null
  image?: string | null
  level: number
  class?: string | null
}

interface FriendEntry {
  friendshipId: string
  friend: FriendSummary
}

interface FriendRequestEntry {
  id: string
  requester: FriendSummary
}

interface SentFriendRequestEntry {
  id: string
  addressee: FriendSummary
}

type FriendsTab = 'LIST' | 'REQUESTS' | 'SEARCH'

const VALID_TABS: FriendsTab[] = ['LIST', 'REQUESTS', 'SEARCH']

export const Route = createFileRoute('/$locale/friends')({
  validateSearch: (search: Record<string, unknown>): { tab?: FriendsTab } => {
    const raw =
      typeof search.tab === 'string' ? search.tab.toUpperCase() : undefined
    return {
      tab: VALID_TABS.includes(raw as FriendsTab)
        ? (raw as FriendsTab)
        : undefined,
    }
  },
  component: FriendsPage,
})

function FriendsPage() {
  const t = useTranslations('Friends')
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  const { tab } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  const activeTab: FriendsTab = tab ?? 'LIST'
  const setActiveTab = (nextTab: FriendsTab) => {
    void navigate({
      search: nextTab === 'LIST' ? {} : { tab: nextTab },
      replace: true,
    })
  }
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResult, setSearchResult] = useState<FriendSummary | null>(null)
  const [searchError, setSearchError] = useState('')
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null)
  const [copiedMyTag, setCopiedMyTag] = useState(false)

  const { data: myProfile } = useQuery<{
    name?: string | null
    userTag?: string | null
  }>({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetch(`${BACKEND_URL}/api/users/me`, {
        headers: { Authorization: `Bearer ${session?.accessToken}` },
      })
      if (!res.ok) throw new Error('Erreur profil')
      return res.json()
    },
    enabled: !!session?.accessToken,
  })

  const handleCopyMyTag = () => {
    if (!myProfile?.name || !myProfile?.userTag) return
    void navigator.clipboard.writeText(`${myProfile.name}#${myProfile.userTag}`)
    setCopiedMyTag(true)
    setTimeout(() => setCopiedMyTag(false), 2000)
  }

  const { data: friends = [], isLoading: loadingFriends } = useQuery<
    FriendEntry[]
  >({
    queryKey: ['friends'],
    queryFn: async () => {
      const res = await fetch(`${BACKEND_URL}/api/friends`, {
        headers: { Authorization: `Bearer ${session?.accessToken}` },
      })
      if (!res.ok) throw new Error('Erreur amis')
      return res.json()
    },
    enabled: !!session?.accessToken,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  })

  const { data: requests = [], isLoading: loadingRequests } = useQuery<
    FriendRequestEntry[]
  >({
    queryKey: ['friend-requests'],
    queryFn: async () => {
      const res = await fetch(`${BACKEND_URL}/api/friends/requests`, {
        headers: { Authorization: `Bearer ${session?.accessToken}` },
      })
      if (!res.ok) throw new Error('Erreur requêtes')
      return res.json()
    },
    enabled: !!session?.accessToken,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  })

  const { data: sentRequests = [], isLoading: loadingSentRequests } = useQuery<
    SentFriendRequestEntry[]
  >({
    queryKey: ['sent-friend-requests'],
    queryFn: async () => {
      const res = await fetch(`${BACKEND_URL}/api/friends/requests/sent`, {
        headers: { Authorization: `Bearer ${session?.accessToken}` },
      })
      if (!res.ok) throw new Error('Erreur requêtes envoyées')
      return res.json()
    },
    enabled: !!session?.accessToken,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  })

  const sendRequestMutation = useMutation({
    mutationFn: async (targetId: string) => {
      const res = await fetch(`${BACKEND_URL}/api/friends/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.accessToken}`,
        },
        body: JSON.stringify({ targetId }),
      })
      if (!res.ok) {
        const error = (await res.json()) as { message?: string }
        throw new Error(error.message || 'Erreur')
      }
    },
    onSuccess: () => {
      toast.success(t('requestSent'))
      setSearchResult(null)
      void queryClient.invalidateQueries({ queryKey: ['sent-friend-requests'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const acceptMutation = useMutation({
    mutationFn: async (friendshipId: string) => {
      const res = await fetch(
        `${BACKEND_URL}/api/friends/accept/${friendshipId}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${session?.accessToken}` },
        },
      )
      if (!res.ok) throw new Error('Erreur acceptation')
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['friends'] })
      void queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
      void queryClient.invalidateQueries({ queryKey: ['sent-friend-requests'] })
    },
  })

  const removeMutation = useMutation({
    mutationFn: async (friendshipId: string) => {
      const res = await fetch(
        `${BACKEND_URL}/api/friends/remove/${friendshipId}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${session?.accessToken}` },
        },
      )
      if (!res.ok) throw new Error('Erreur suppression')
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['friends'] })
      void queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
      void queryClient.invalidateQueries({ queryKey: ['sent-friend-requests'] })
    },
  })

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault()
    setSearchError('')
    setSearchResult(null)

    if (!searchQuery.includes('#')) {
      setSearchError(t('searchPlaceholder'))
      return
    }

    try {
      const encodedQuery = encodeURIComponent(searchQuery)
      const res = await fetch(
        `${BACKEND_URL}/api/users/search?q=${encodedQuery}`,
        {
          headers: { Authorization: `Bearer ${session?.accessToken}` },
        },
      )

      if (!res.ok) throw new Error(t('noResults'))

      const data = (await res.json()) as FriendSummary
      setSearchResult(data)
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : t('noResults'))
    }
  }

  return (
    <div className="min-h-screen flex bg-gray-900 text-white font-press">
      <Sidebar />

      <main className="flex-1 px-4 pb-8 pt-16 md:p-8 flex flex-col max-w-4xl mx-auto w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-yellow-400 flex items-center gap-2.5">
            <Users className="w-6 h-6 sm:w-8 sm:h-8 shrink-0" />
            <span className="truncate">{t('title')}</span>
          </h1>

          {myProfile?.name && myProfile?.userTag && (
            <button
              type="button"
              onClick={handleCopyMyTag}
              className="flex items-center justify-between sm:justify-start gap-2 bg-gray-800 hover:bg-gray-700 border-2 border-gray-600 hover:border-yellow-500 px-3 py-2.5 rounded-lg text-[10px] sm:text-xs transition-all cursor-pointer w-full sm:w-auto min-w-0"
              title="Copier ton tag"
            >
              <span className="text-gray-400 shrink-0">Mon tag :</span>
              <span className="text-yellow-400 font-bold truncate">
                {myProfile.name}#{myProfile.userTag}
              </span>
              {copiedMyTag ? (
                <Check size={14} className="text-green-400 shrink-0" />
              ) : (
                <Copy size={14} className="text-gray-400 shrink-0" />
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 mb-6 bg-gray-800 p-1.5 sm:p-2 rounded-lg border border-gray-700">
          {(
            [
              {
                id: 'LIST',
                label: t('myFriends'),
                icon: UserCheck,
                count: friends.length,
              },
              {
                id: 'REQUESTS',
                label: t('requests'),
                icon: UserPlus,
                count: requests.length,
              },
              { id: 'SEARCH', label: t('search'), icon: Search, count: 0 },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2.5 sm:py-3 px-1.5 sm:px-4 rounded text-[9px] sm:text-xs md:text-sm font-bold transition-all min-w-0 ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-gray-900 text-gray-400 hover:bg-gray-700'
              }`}
            >
              <tab.icon size={15} className="shrink-0" />
              <span className="truncate max-w-full">{tab.label}</span>
              {tab.count > 0 && (
                <span className="sm:static absolute top-1 right-1 bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded-full leading-none">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {activeTab === 'LIST' && (
          <div className="space-y-3">
            {loadingFriends ? (
              <Loader2
                className="animate-spin mx-auto text-blue-500 my-10"
                size={32}
              />
            ) : friends.length === 0 ? (
              <p className="text-center text-gray-500 my-10">
                {t('noFriends')}
              </p>
            ) : (
              friends.map((f) => (
                <div
                  key={f.friendshipId}
                  onClick={() => setSelectedFriendId(f.friend.id)}
                  className="bg-gray-800 border-2 border-gray-700 hover:border-yellow-500 hover:bg-gray-750 p-4 rounded-lg flex items-center justify-between cursor-pointer transition-all"
                >
                  {' '}
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-700 rounded-full border border-gray-600 overflow-hidden">
                      <img
                        src={`/${f.friend.image || 'char-male.png'}`}
                        alt="avatar"
                        className="w-full h-full object-cover"
                        style={{ imageRendering: 'pixelated' }}
                      />
                    </div>
                    <div>
                      <p className="font-bold text-white text-sm md:text-base">
                        {f.friend.name}{' '}
                        <span className="text-gray-500 text-xs">
                          #{f.friend.userTag}
                        </span>
                      </p>
                      <p className="text-[10px] text-yellow-400 mt-1">
                        {t('level')} {f.friend.level} • {f.friend.class}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      removeMutation.mutate(f.friendshipId)
                    }}
                    className="p-2 bg-red-900/50 hover:bg-red-600 border border-red-800 text-white rounded transition-colors"
                    title={t('remove')}
                  >
                    <UserMinus size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'REQUESTS' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <h2 className="text-xs sm:text-sm font-bold text-blue-400 uppercase tracking-wider">
                Reçues ({requests.length})
              </h2>
              {loadingRequests ? (
                <Loader2
                  className="animate-spin mx-auto text-blue-500 my-6"
                  size={28}
                />
              ) : requests.length === 0 ? (
                <p className="text-center text-gray-500 text-xs my-6">
                  {t('noRequests')}
                </p>
              ) : (
                requests.map((req) => (
                  <div
                    key={req.id}
                    className="bg-gray-800 border-2 border-blue-900/50 p-4 rounded-lg flex flex-col md:flex-row items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 w-full md:w-auto min-w-0">
                      <div className="w-12 h-12 bg-gray-700 rounded-full border border-gray-600 overflow-hidden shrink-0">
                        <img
                          src={`/${req.requester.image || 'char-male.png'}`}
                          alt="avatar"
                          className="w-full h-full object-cover"
                          style={{ imageRendering: 'pixelated' }}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-white text-sm truncate">
                          {req.requester.name}{' '}
                          <span className="text-gray-500 text-xs">
                            #{req.requester.userTag}
                          </span>
                        </p>
                        <p className="text-[10px] text-yellow-400">
                          {t('level')} {req.requester.level}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 w-full md:w-auto">
                      <button
                        onClick={() => acceptMutation.mutate(req.id)}
                        disabled={acceptMutation.isPending}
                        className="flex-1 md:flex-none flex items-center justify-center gap-1 px-4 py-2 bg-green-600 hover:bg-green-500 text-white font-bold rounded text-xs"
                      >
                        <Check size={16} /> {t('accept')}
                      </button>
                      <button
                        onClick={() => removeMutation.mutate(req.id)}
                        disabled={removeMutation.isPending}
                        className="flex-1 md:flex-none flex items-center justify-center gap-1 px-4 py-2 bg-gray-700 hover:bg-red-600 text-white font-bold rounded text-xs"
                      >
                        <X size={16} /> {t('decline')}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 border-t border-gray-800 pt-5">
              <h2 className="text-xs sm:text-sm font-bold text-yellow-400 uppercase tracking-wider">
                Envoyées ({sentRequests.length})
              </h2>
              {loadingSentRequests ? (
                <Loader2
                  className="animate-spin mx-auto text-yellow-500 my-6"
                  size={28}
                />
              ) : sentRequests.length === 0 ? (
                <p className="text-center text-gray-500 text-xs my-6">
                  Aucune demande envoyée en attente.
                </p>
              ) : (
                sentRequests.map((req) => (
                  <div
                    key={req.id}
                    className="bg-gray-800 border-2 border-gray-700 p-4 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 w-full sm:w-auto min-w-0">
                      <div className="w-12 h-12 bg-gray-700 rounded-full border border-gray-600 overflow-hidden shrink-0">
                        <img
                          src={`/${req.addressee.image || 'char-male.png'}`}
                          alt="avatar"
                          className="w-full h-full object-cover"
                          style={{ imageRendering: 'pixelated' }}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-white text-sm truncate">
                          {req.addressee.name}{' '}
                          <span className="text-gray-500 text-xs">
                            #{req.addressee.userTag}
                          </span>
                        </p>
                        <p className="text-[10px] text-gray-400">
                          {t('level')} {req.addressee.level} • En attente
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeMutation.mutate(req.id)}
                      disabled={removeMutation.isPending}
                      className="w-full sm:w-auto flex items-center justify-center gap-1 px-4 py-2 bg-gray-700 hover:bg-red-600 text-white font-bold rounded text-xs shrink-0"
                    >
                      <X size={15} /> Annuler
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'SEARCH' && (
          <div>
            <form
              onSubmit={handleSearch}
              className="flex flex-col sm:flex-row gap-2 mb-6"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="flex-1 min-w-0 bg-gray-800 border-2 border-gray-600 focus:border-blue-500 p-3 rounded-lg text-xs sm:text-sm text-white outline-none"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-500 px-5 py-3 font-bold rounded-lg text-xs sm:text-sm text-white flex items-center justify-center gap-2 shrink-0"
              >
                <Search size={16} />
                <span>{t('searchBtn')}</span>
              </button>
            </form>

            {searchError && (
              <p className="text-red-400 text-center text-xs sm:text-sm font-bold">
                {searchError}
              </p>
            )}

            {searchResult && (
              <div className="bg-gray-800 border-2 border-blue-500 p-4 sm:p-6 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in zoom-in-95">
                <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto min-w-0">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-700 rounded-full border-2 border-yellow-400 overflow-hidden shrink-0">
                    <img
                      src={`/${searchResult.image || 'char-male.png'}`}
                      alt="avatar"
                      className="w-full h-full object-cover"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-xl font-bold text-white truncate">
                      {searchResult.name}{' '}
                      <span className="text-gray-500 text-xs sm:text-sm">
                        #{searchResult.userTag}
                      </span>
                    </h3>
                    <p className="text-yellow-400 text-[10px] sm:text-xs mt-1">
                      {t('level')} {searchResult.level} • {searchResult.class}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => sendRequestMutation.mutate(searchResult.id)}
                  disabled={sendRequestMutation.isPending}
                  className="w-full sm:w-auto px-5 py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-lg text-xs sm:text-sm flex items-center justify-center gap-2 disabled:opacity-50 shrink-0"
                >
                  {sendRequestMutation.isPending ? (
                    <Loader2 className="animate-spin" size={16} />
                  ) : (
                    <UserPlus size={16} />
                  )}
                  {t('addFriend')}
                </button>
              </div>
            )}
          </div>
        )}
        {selectedFriendId && (
          <FriendProfileModal
            friendId={selectedFriendId}
            onClose={() => setSelectedFriendId(null)}
          />
        )}
      </main>
    </div>
  )
}
