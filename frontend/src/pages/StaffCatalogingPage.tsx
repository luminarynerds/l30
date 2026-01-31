import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import { searchCatalog, createCatalogItem, updateCatalogItem, deleteCatalogItem, CatalogItem, CatalogItemCreate, CatalogSearchResult } from "../services/api"
import { Search, Plus, Edit, Trash2, X, Loader2, Book, Disc, Headphones, Newspaper, Film, Gamepad2, Package, Check, AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react"
import toast from "react-hot-toast"

const ITEM_TYPES = [
  { value: "book", label: "Book", icon: Book },
  { value: "audiobook", label: "Audiobook", icon: Headphones },
  { value: "ebook", label: "E-Book", icon: Book },
  { value: "dvd", label: "DVD", icon: Film },
  { value: "bluray", label: "Blu-ray", icon: Film },
  { value: "cd", label: "CD", icon: Disc },
  { value: "vinyl", label: "Vinyl", icon: Disc },
  { value: "magazine", label: "Magazine", icon: Newspaper },
  { value: "game", label: "Video Game", icon: Gamepad2 },
  { value: "equipment", label: "Equipment", icon: Package },
  { value: "kit", label: "Kit", icon: Package },
  { value: "other", label: "Other", icon: Package },
]
const ITEM_STATUSES = [{ value: "available", label: "Available" }, { value: "checked_out", label: "Checked Out" }, { value: "on_hold", label: "On Hold" }, { value: "in_transit", label: "In Transit" }, { value: "lost", label: "Lost" }, { value: "damaged", label: "Damaged" }]
interface FormData {
  title: string; author: string; isbn: string; item_type: string; publication_year: string; publisher: string;
  description: string; subjects: string; location: string; barcode: string; status: string;
  // Multimedia - DVD/Blu-ray
  director: string; actors: string; runtime_minutes: string; media_format: string; content_rating: string;
  disc_count: string; studio: string;
  // Multimedia - CD/Vinyl
  artist: string; track_count: string; music_genre: string;
  // Multimedia - Games
  platform: string; player_count: string; game_genre: string;
  // Multimedia - Equipment/Kits
  brand: string; model_number: string; dimensions: string; material: string; kit_contents: string;
}
const emptyForm: FormData = {
  title: "", author: "", isbn: "", item_type: "book", publication_year: "", publisher: "",
  description: "", subjects: "", location: "", barcode: "", status: "available",
  // Multimedia - DVD/Blu-ray
  director: "", actors: "", runtime_minutes: "", media_format: "", content_rating: "",
  disc_count: "", studio: "",
  // Multimedia - CD/Vinyl
  artist: "", track_count: "", music_genre: "",
  // Multimedia - Games
  platform: "", player_count: "", game_genre: "",
  // Multimedia - Equipment/Kits
  brand: "", model_number: "", dimensions: "", material: "", kit_contents: "",
}

export default function StaffCatalogingPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<CatalogSearchResult | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null)
  const [formData, setFormData] = useState<FormData>(emptyForm)
  const [isSaving, setIsSaving] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<CatalogItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => { if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) { toast.error("Staff access required"); navigate("/account") } }, [authLoading, isAuthenticated, user, navigate])
  const handleSearch = useCallback(async (page = 1) => { if (!token) return; setIsSearching(true); try { const result = await searchCatalog({ query: searchQuery, page, per_page: 20 }); setSearchResults(result); setCurrentPage(page) } catch { toast.error("Search failed") } finally { setIsSearching(false) } }, [token, searchQuery])
  useEffect(() => { if (token && isAuthenticated && user?.role !== "PATRON") handleSearch(1) }, [token, isAuthenticated, user])
  const handleSearchSubmit = (e: React.FormEvent) => { e.preventDefault(); handleSearch(1) }
  const openAddForm = () => { setFormData(emptyForm); setEditingItem(null); setShowAddForm(true) }
  const openEditForm = (item: CatalogItem) => { setFormData({
    title: item.title || "", author: item.author || "", isbn: item.isbn || "", item_type: item.item_type || "book",
    publication_year: item.publication_year?.toString() || "", publisher: item.publisher || "",
    description: item.description || "", subjects: item.subjects || "", location: item.location || "",
    barcode: item.barcode || "", status: item.status || "available",
    // Multimedia - DVD/Blu-ray
    director: item.director || "", actors: item.actors || "", runtime_minutes: item.runtime_minutes?.toString() || "",
    media_format: item.media_format || "", content_rating: item.content_rating || "",
    disc_count: item.disc_count?.toString() || "", studio: item.studio || "",
    // Multimedia - CD/Vinyl
    artist: item.artist || "", track_count: item.track_count?.toString() || "", music_genre: item.music_genre || "",
    // Multimedia - Games
    platform: item.platform || "", player_count: item.player_count || "", game_genre: item.game_genre || "",
    // Multimedia - Equipment/Kits
    brand: item.brand || "", model_number: item.model_number || "", dimensions: item.dimensions || "",
    material: item.material || "", kit_contents: item.kit_contents || "",
  }); setEditingItem(item); setShowAddForm(true) }
  const closeForm = () => { setShowAddForm(false); setEditingItem(null); setFormData(emptyForm) }
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { const { name, value } = e.target; setFormData((prev) => ({ ...prev, [name]: value })) }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!token) return; if (!formData.title.trim()) { toast.error("Title is required"); return };
    setIsSaving(true);
    try {
      const payload: CatalogItemCreate = { title: formData.title.trim(), item_type: formData.item_type };
      if (formData.author.trim()) payload.author = formData.author.trim();
      if (formData.isbn.trim()) payload.isbn = formData.isbn.trim();
      if (formData.publication_year) payload.publication_year = parseInt(formData.publication_year);
      if (formData.publisher.trim()) payload.publisher = formData.publisher.trim();
      if (formData.description.trim()) payload.description = formData.description.trim();
      if (formData.subjects.trim()) payload.subjects = formData.subjects.trim();
      if (formData.location.trim()) payload.location = formData.location.trim();
      if (formData.barcode.trim()) payload.barcode = formData.barcode.trim();
      if (formData.status) payload.status = formData.status;
      // Multimedia - DVD/Blu-ray
      if (formData.director.trim()) payload.director = formData.director.trim();
      if (formData.actors.trim()) payload.actors = formData.actors.trim();
      if (formData.runtime_minutes) payload.runtime_minutes = parseInt(formData.runtime_minutes);
      if (formData.media_format) payload.media_format = formData.media_format;
      if (formData.content_rating) payload.content_rating = formData.content_rating;
      if (formData.disc_count) payload.disc_count = parseInt(formData.disc_count);
      if (formData.studio.trim()) payload.studio = formData.studio.trim();
      // Multimedia - CD/Vinyl
      if (formData.artist.trim()) payload.artist = formData.artist.trim();
      if (formData.track_count) payload.track_count = parseInt(formData.track_count);
      if (formData.music_genre.trim()) payload.music_genre = formData.music_genre.trim();
      // Multimedia - Games
      if (formData.platform.trim()) payload.platform = formData.platform.trim();
      if (formData.player_count.trim()) payload.player_count = formData.player_count.trim();
      if (formData.game_genre.trim()) payload.game_genre = formData.game_genre.trim();
      // Multimedia - Equipment/Kits
      if (formData.brand.trim()) payload.brand = formData.brand.trim();
      if (formData.model_number.trim()) payload.model_number = formData.model_number.trim();
      if (formData.dimensions.trim()) payload.dimensions = formData.dimensions.trim();
      if (formData.material.trim()) payload.material = formData.material.trim();
      if (formData.kit_contents.trim()) payload.kit_contents = formData.kit_contents.trim();
      if (editingItem) { await updateCatalogItem(token, editingItem.id, payload); toast.success("Item updated") }
      else { await createCatalogItem(token, payload); toast.success("Item created") };
      closeForm(); handleSearch(currentPage)
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed") } finally { setIsSaving(false) }
  }
  const handleDelete = async () => { if (!token || !deleteConfirm) return; setIsDeleting(true); try { await deleteCatalogItem(token, deleteConfirm.id); toast.success("Item deleted"); setDeleteConfirm(null); handleSearch(currentPage) } catch (err) { toast.error(err instanceof Error ? err.message : "Failed") } finally { setIsDeleting(false) } }
  const getTypeIcon = (type: string) => { const f = ITEM_TYPES.find((t) => t.value === type); const I = f?.icon || Package; return <I aria-hidden="true" className="w-4 h-4" /> }
  const getStatusBadge = (status: string) => { const f = ITEM_STATUSES.find((s) => s.value === status); const label = f?.label || status; const c = status === "available" ? "bg-lsc-cream text-lsc-orange dark:bg-lsc-brown/30 dark:text-lsc-orange-light" : status === "checked_out" || status === "on_hold" ? "bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange-light" : status === "lost" || status === "damaged" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" : "bg-lsc-cream text-lsc-dark dark:bg-lsc-brown dark:text-lsc-cream/80"; return <span className={`px-2 py-0.5 text-xs font-medium rounded ${c}`}>{label}</span> }

  if (authLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" /></div>
  if (!isAuthenticated || !user || user.role === "PATRON") return <></>

  return (<div className="min-h-screen"><div className="flex flex-col lg:flex-row gap-6"><StaffSidebar activeTab="cataloging" /><section className="flex-1 min-w-0 space-y-6"><div className="flex items-center justify-between"><div><h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Catalog Management</h1><p className="text-lsc-dark/70 dark:text-lsc-cream/70">Add, edit, and manage library items</p></div><button onClick={openAddForm} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl font-medium"><Plus aria-hidden="true" className="w-4 h-4" />Add Item</button></div><div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm"><form onSubmit={handleSearchSubmit} className="flex gap-2"><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search by title, author, ISBN, or barcode..." className="flex-1 px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange" /><button type="submit" disabled={isSearching} className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange disabled:bg-lsc-orange text-white rounded-2xl font-medium flex items-center gap-2">{isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}Search</button></form></div><div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden"><div className="overflow-x-auto"><table className="w-full"><thead className="bg-lsc-cream dark:bg-lsc-brown/50"><tr><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Title</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Author</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Type</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Status</th><th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">ISBN/Barcode</th><th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-lsc-border dark:divide-earth-700">{isSearching ? <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange mx-auto" /></td></tr> : !searchResults || searchResults.items.length === 0 ? <tr><td colSpan={6} className="px-4 py-12 text-center text-lsc-dark/70 dark:text-lsc-cream/70">No items found</td></tr> : searchResults.items.map((item) => (<tr key={item.id} className="hover:bg-lsc-cream dark:hover:bg-lsc-brown/30"><td className="px-4 py-3"><p className="font-medium text-lsc-dark dark:text-lsc-cream truncate max-w-xs">{item.title}</p>{item.publication_year && <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{item.publication_year}</p>}</td><td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80 truncate max-w-xs">{item.author || "-"}</td><td className="px-4 py-3"><div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">{getTypeIcon(item.item_type)}<span className="text-sm">{ITEM_TYPES.find((t) => t.value === item.item_type)?.label || item.item_type}</span></div></td><td className="px-4 py-3">{getStatusBadge(item.status)}</td><td className="px-4 py-3 font-mono text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{item.isbn || item.barcode || "-"}</td><td className="px-4 py-3 text-right"><div className="flex items-center justify-end gap-2"><button onClick={() => openEditForm(item)} className="p-2 text-lsc-dark/70 hover:text-lsc-orange dark:text-lsc-cream/70 dark:hover:text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-dark/20 rounded-2xl" title="Edit"><Edit aria-hidden="true" className="w-4 h-4" /></button><button onClick={() => setDeleteConfirm(item)} className="p-2 text-lsc-dark/70 hover:text-red-600 dark:text-lsc-cream/70 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl" title="Delete"><Trash2 className="w-4 h-4" /></button></div></td></tr>))}</tbody></table></div>{searchResults && searchResults.pages > 1 && <div className="px-4 py-3 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between"><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Page {currentPage} of {searchResults.pages}</p><div className="flex items-center gap-2"><button onClick={() => handleSearch(currentPage - 1)} disabled={currentPage <= 1} className="p-2 text-lsc-dark/70 disabled:opacity-50"><ChevronLeft aria-hidden="true" className="w-5 h-5" /></button><button onClick={() => handleSearch(currentPage + 1)} disabled={currentPage >= searchResults.pages} className="p-2 text-lsc-dark/70 disabled:opacity-50"><ChevronRight aria-hidden="true" className="w-5 h-5" /></button></div></div>}</div></section></div>{showAddForm && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"><div className="sticky top-0 bg-lsc-white dark:bg-earth-800 px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between"><h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{editingItem ? "Edit Item" : "Add New Item"}</h2><button onClick={closeForm} className="p-2 text-lsc-dark/50 hover:text-lsc-dark/70 dark:hover:text-lsc-border rounded-2xl"><X aria-hidden="true" className="w-5 h-5" /></button></div><form onSubmit={handleSubmit} className="p-6 space-y-4"><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="md:col-span-2"><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Title *</label><input type="text" name="title" value={formData.title} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" required /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Author</label><input type="text" name="author" value={formData.author} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">ISBN</label><input type="text" name="isbn" value={formData.isbn} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream font-mono" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Type</label><select name="item_type" value={formData.item_type} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream">{ITEM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Status</label><select name="status" value={formData.status} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream">{ITEM_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Year</label><input type="number" name="publication_year" value={formData.publication_year} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Publisher</label><input type="text" name="publisher" value={formData.publisher} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Location</label><input type="text" name="location" value={formData.location} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Barcode</label><input type="text" name="barcode" value={formData.barcode} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream font-mono" /></div><div className="md:col-span-2"><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Subjects</label><input type="text" name="subjects" value={formData.subjects} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div><div className="md:col-span-2"><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Description</label><textarea name="description" value={formData.description} onChange={handleFormChange} rows={3} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream resize-none" /></div>

{/* Multimedia fields - DVD/Blu-ray */}
{(formData.item_type === "dvd" || formData.item_type === "bluray") && (<>
  <div className="md:col-span-2 pt-4 border-t border-lsc-border dark:border-earth-700"><p className="text-sm font-semibold text-lsc-orange">DVD/Blu-ray Details</p></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Director</label><input type="text" name="director" value={formData.director} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Studio</label><input type="text" name="studio" value={formData.studio} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div className="md:col-span-2"><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Cast (comma-separated)</label><input type="text" name="actors" value={formData.actors} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Runtime (minutes)</label><input type="number" name="runtime_minutes" value={formData.runtime_minutes} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Content Rating</label><select name="content_rating" value={formData.content_rating} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"><option value="">Select...</option><option value="G">G</option><option value="PG">PG</option><option value="PG-13">PG-13</option><option value="R">R</option><option value="NC-17">NC-17</option><option value="Unrated">Unrated</option><option value="Not Rated">Not Rated</option></select></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Disc Count</label><input type="number" name="disc_count" value={formData.disc_count} onChange={handleFormChange} min="1" className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Media Format</label><select name="media_format" value={formData.media_format} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"><option value="">Select...</option><option value="dvd">DVD</option><option value="bluray">Blu-ray</option><option value="vhs">VHS</option><option value="laserdisc">LaserDisc</option></select></div>
</>)}

{/* Multimedia fields - CD/Vinyl */}
{(formData.item_type === "cd" || formData.item_type === "vinyl") && (<>
  <div className="md:col-span-2 pt-4 border-t border-lsc-border dark:border-earth-700"><p className="text-sm font-semibold text-lsc-orange">Music Details</p></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Artist</label><input type="text" name="artist" value={formData.artist} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Music Genre</label><input type="text" name="music_genre" value={formData.music_genre} onChange={handleFormChange} placeholder="e.g., Rock, Jazz, Classical" className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Track Count</label><input type="number" name="track_count" value={formData.track_count} onChange={handleFormChange} min="1" className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Runtime (minutes)</label><input type="number" name="runtime_minutes" value={formData.runtime_minutes} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Disc Count</label><input type="number" name="disc_count" value={formData.disc_count} onChange={handleFormChange} min="1" className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Media Format</label><select name="media_format" value={formData.media_format} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"><option value="">Select...</option><option value="cd">CD</option><option value="vinyl_lp">Vinyl LP</option><option value="vinyl_45">Vinyl 45</option><option value="cassette">Cassette</option></select></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Content Rating</label><select name="content_rating" value={formData.content_rating} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"><option value="">Select...</option><option value="Explicit">Explicit</option><option value="Clean">Clean</option></select></div>
</>)}

{/* Multimedia fields - Games */}
{formData.item_type === "game" && (<>
  <div className="md:col-span-2 pt-4 border-t border-lsc-border dark:border-earth-700"><p className="text-sm font-semibold text-lsc-orange">Video Game Details</p></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Platform</label><input type="text" name="platform" value={formData.platform} onChange={handleFormChange} placeholder="e.g., PlayStation 5, Nintendo Switch" className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Game Genre</label><input type="text" name="game_genre" value={formData.game_genre} onChange={handleFormChange} placeholder="e.g., Action, RPG, Puzzle" className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Players</label><input type="text" name="player_count" value={formData.player_count} onChange={handleFormChange} placeholder="e.g., 1-4 players" className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">ESRB Rating</label><select name="content_rating" value={formData.content_rating} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"><option value="">Select...</option><option value="E">E - Everyone</option><option value="E10+">E10+ - Everyone 10+</option><option value="T">T - Teen</option><option value="M">M - Mature</option><option value="AO">AO - Adults Only</option></select></div>
</>)}

{/* Multimedia fields - Equipment/Kits */}
{(formData.item_type === "equipment" || formData.item_type === "kit") && (<>
  <div className="md:col-span-2 pt-4 border-t border-lsc-border dark:border-earth-700"><p className="text-sm font-semibold text-lsc-orange">{formData.item_type === "kit" ? "Kit" : "Equipment"} Details</p></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Brand</label><input type="text" name="brand" value={formData.brand} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Model Number</label><input type="text" name="model_number" value={formData.model_number} onChange={handleFormChange} className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Dimensions</label><input type="text" name="dimensions" value={formData.dimensions} onChange={handleFormChange} placeholder="e.g., 9 inch round, 12x9x3 inches" className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Material</label><input type="text" name="material" value={formData.material} onChange={handleFormChange} placeholder="e.g., Aluminum, Silicone, Plastic" className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" /></div>
  {formData.item_type === "kit" && (
    <div className="md:col-span-2"><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Kit Contents</label><textarea name="kit_contents" value={formData.kit_contents} onChange={handleFormChange} rows={3} placeholder="List of items included in the kit..." className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream resize-none" /></div>
  )}
</>)}

</div><div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700"><button type="button" onClick={closeForm} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl font-medium">Cancel</button><button type="submit" disabled={isSaving} className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange disabled:bg-lsc-orange text-white rounded-2xl font-medium flex items-center gap-2">{isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Check aria-hidden="true" className="w-4 h-4" />}{editingItem ? "Update" : "Create"}</button></div></form></div></div>}{deleteConfirm && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl w-full max-w-md p-6"><div className="flex items-start gap-4"><div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center"><AlertTriangle aria-hidden="true" className="w-6 h-6 text-red-600 dark:text-red-400" /></div><div><h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Delete Item</h3><p className="text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">Delete "{deleteConfirm.title}"?</p></div></div><div className="flex justify-end gap-3 mt-6"><button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl font-medium">Cancel</button><button onClick={handleDelete} disabled={isDeleting} className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-2xl font-medium flex items-center gap-2">{isDeleting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Trash2 className="w-4 h-4" />}Delete</button></div></div></div>}</div>)
}
