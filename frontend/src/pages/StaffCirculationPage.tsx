import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import { searchPatrons, getPatronCheckouts, staffCheckoutItem, staffCheckinItem, Patron, PatronCheckout } from "../services/api"
import { Search, User, Book, Calendar, AlertTriangle, Loader2, X, CreditCard, Mail, Phone } from "lucide-react"
import toast from "react-hot-toast"

export default function StaffCirculationPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [patronQuery, setPatronQuery] = useState("")
  const [searchResults, setSearchResults] = useState<Patron[]>([])
  const [selectedPatron, setSelectedPatron] = useState<Patron | null>(null)
  const [patronCheckouts, setPatronCheckouts] = useState<PatronCheckout[]>([])
  const [itemBarcode, setItemBarcode] = useState("")
  const [checkinBarcode, setCheckinBarcode] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [isCheckingIn, setIsCheckingIn] = useState(false)
  const [loadingCheckouts, setLoadingCheckouts] = useState(false)

  useEffect(() => { if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) { toast.error("Staff access required"); navigate("/account") } }, [authLoading, isAuthenticated, user, navigate])

  const handlePatronSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !patronQuery.trim()) return
    setIsSearching(true)
    try {
      const result = await searchPatrons(token, patronQuery)
      setSearchResults(result.patrons)
      if (result.patrons.length === 0) toast("No patrons found")
    } catch { toast.error("Search failed") } finally { setIsSearching(false) }
  }

  const selectPatron = async (patron: Patron) => {
    setSelectedPatron(patron)
    setSearchResults([])
    setPatronQuery("")
    if (!token) return
    setLoadingCheckouts(true)
    try {
      const checkouts = await getPatronCheckouts(token, patron.id)
      setPatronCheckouts(checkouts)
    } catch { toast.error("Failed to load checkouts") } finally { setLoadingCheckouts(false) }
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !selectedPatron || !itemBarcode.trim()) return
    setIsCheckingOut(true)
    try {
      await staffCheckoutItem(token, selectedPatron.id, itemBarcode)
      toast.success("Item checked out!")
      setItemBarcode("")
      const checkouts = await getPatronCheckouts(token, selectedPatron.id)
      setPatronCheckouts(checkouts)
    } catch (err) { toast.error(err instanceof Error ? err.message : "Checkout failed") } finally { setIsCheckingOut(false) }
  }

  const handleCheckin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !checkinBarcode.trim()) return
    setIsCheckingIn(true)
    try {
      const result = await staffCheckinItem(token, checkinBarcode)
      toast.success(result.message || "Item checked in!")
      setCheckinBarcode("")
      if (selectedPatron) {
        const checkouts = await getPatronCheckouts(token, selectedPatron.id)
        setPatronCheckouts(checkouts)
      }
    } catch (err) { toast.error(err instanceof Error ? err.message : "Check-in failed") } finally { setIsCheckingIn(false) }
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  const isOverdue = (d: string) => new Date(d) < new Date()

  if (authLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" /></div>
  if (!isAuthenticated || !user || user.role === "PATRON") return <></>

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="circulation" />
        <section className="flex-1 min-w-0 space-y-6">
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Circulation Desk</h1>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-6">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Find Patron</h2>
                <form onSubmit={handlePatronSearch} className="flex gap-2">
                  <input type="text" value={patronQuery} onChange={(e) => setPatronQuery(e.target.value)} aria-label="Search patrons by name, email, or card number" placeholder="Search by name, email, or card number" className="flex-1 px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent" />
                  <button type="submit" disabled={isSearching} className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange disabled:bg-lsc-orange text-white rounded-2xl font-medium flex items-center gap-2">{isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}Search</button>
                </form>
                {searchResults.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {searchResults.map((patron) => (
                      <button key={patron.id} onClick={() => selectPatron(patron)} className="w-full flex items-center gap-3 p-3 bg-lsc-cream dark:bg-lsc-brown/50 hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-2xl transition-colors text-left">
                        <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-full flex items-center justify-center"><User aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/50" /></div>
                        <div className="flex-1 min-w-0"><p className="font-medium text-lsc-dark dark:text-lsc-cream">{patron.first_name} {patron.last_name}</p><p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">{patron.email}</p></div>
                        <span className="text-xs font-mono text-lsc-dark/70 dark:text-lsc-cream/80">{patron.library_card}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {selectedPatron && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                  <div className="flex items-start justify-between mb-4">
                    <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Selected Patron</h2>
                    <button aria-label="Clear selected patron" onClick={() => { setSelectedPatron(null); setPatronCheckouts([]) }} className="text-lsc-dark/50 hover:text-lsc-dark/70 dark:hover:text-lsc-border"><X aria-hidden="true" className="w-5 h-5" /></button>
                  </div>
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 bg-lsc-cream dark:bg-lsc-brown/30 rounded-full flex items-center justify-center"><User aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/50" /></div>
                    <div><p className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">{selectedPatron.first_name} {selectedPatron.last_name}</p>{!selectedPatron.is_active && <span className="inline-block px-2 py-0.5 text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded">Blocked</span>}</div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-lsc-dark/60 dark:text-lsc-cream/80"><Mail aria-hidden="true" className="w-4 h-4" />{selectedPatron.email}</div>
                    {selectedPatron.phone && <div className="flex items-center gap-2 text-lsc-dark/60 dark:text-lsc-cream/80"><Phone aria-hidden="true" className="w-4 h-4" />{selectedPatron.phone}</div>}
                    {selectedPatron.library_card && <div className="flex items-center gap-2 text-lsc-dark/60 dark:text-lsc-cream/80"><CreditCard aria-hidden="true" className="w-4 h-4" /><span className="font-mono">{selectedPatron.library_card}</span></div>}
                  </div>
                  <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700">
                    <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">Quick Checkout</h3>
                    <form onSubmit={handleCheckout} className="flex gap-2">
                      <input type="text" value={itemBarcode} onChange={(e) => setItemBarcode(e.target.value)} aria-label="Item barcode" placeholder="Scan or enter item barcode" className="flex-1 px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent font-mono" disabled={!selectedPatron.is_active} />
                      <button type="submit" disabled={isCheckingOut || !selectedPatron.is_active} className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange disabled:bg-lsc-orange text-white rounded-2xl font-medium">{isCheckingOut ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : "Check Out"}</button>
                    </form>
                    {!selectedPatron.is_active && <p className="text-sm text-red-600 dark:text-red-400 mt-2">This patron is blocked and cannot check out items.</p>}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Quick Check-In</h2>
                <form onSubmit={handleCheckin} className="flex gap-2">
                  <input type="text" value={checkinBarcode} onChange={(e) => setCheckinBarcode(e.target.value)} aria-label="Item barcode" placeholder="Scan or enter item barcode" className="flex-1 px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent font-mono" />
                  <button type="submit" disabled={isCheckingIn} className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange disabled:bg-sage-400 text-white rounded-2xl font-medium">{isCheckingIn ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : "Check In"}</button>
                </form>
              </div>

              {selectedPatron && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                  <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Current Checkouts ({patronCheckouts.length})</h2>
                  {loadingCheckouts ? (
                    <div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" /></div>
                  ) : patronCheckouts.length === 0 ? (
                    <p className="text-lsc-dark/60 dark:text-lsc-cream/80 text-center py-8">No items checked out</p>
                  ) : (
                    <div className="space-y-3">
                      {patronCheckouts.map((checkout) => (
                        <div key={checkout.id} className={`flex items-start gap-3 p-3 rounded-2xl ${isOverdue(checkout.due_date) ? "bg-lsc-cream dark:bg-lsc-dark/20" : "bg-lsc-cream dark:bg-lsc-brown/50"}`}>
                          <Book className={`w-5 h-5 mt-0.5 ${isOverdue(checkout.due_date) ? "text-lsc-orange dark:text-lsc-orange-light" : "text-lsc-dark dark:text-lsc-cream/80"}`} />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream">{checkout.item_title || "Unknown Item"}</p>
                            {checkout.item_author && <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">by {checkout.item_author}</p>}
                            <div className="flex items-center gap-2 mt-1">
                              {isOverdue(checkout.due_date) ? <span className="flex items-center gap-1 text-xs font-medium text-lsc-orange dark:text-lsc-orange-light"><AlertTriangle aria-hidden="true" className="w-3 h-3" />Overdue - was due {formatDate(checkout.due_date)}</span> : <span className="flex items-center gap-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/80"><Calendar aria-hidden="true" className="w-3 h-3" />Due {formatDate(checkout.due_date)}</span>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
