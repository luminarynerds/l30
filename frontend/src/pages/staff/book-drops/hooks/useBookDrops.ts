import { useState, useCallback } from "react"
import {
  listBookDrops,
  createBookDrop,
  updateBookDrop,
  deleteBookDrop,
  BookDrop,
  BookDropCreate,
  BookDropStatus,
} from "../../api/book-drop-api"
import toast from "react-hot-toast"

export interface BookDropFormState extends BookDropCreate {
  status?: BookDropStatus
}

export function useBookDrops() {
  const [bookDrops, setBookDrops] = useState<BookDrop[]>([])
  const [bookDropFilter, setBookDropFilter] = useState<"all" | BookDropStatus>("all")
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const defaultFormState: BookDropFormState = {
    name: "",
    code: "",
    branch_location: "",
    description: "",
    physical_location: "",
    backdate_mode: "none",
    backdate_fixed_time: "",
    backdate_hours: undefined,
    backdate_days: undefined,
    processing_start_time: "",
    processing_end_time: "",
    exempt_overnight_fines: false,
    max_backdate_hours: undefined,
  }

  const [bookDropForm, setBookDropForm] = useState<BookDropFormState>(defaultFormState)
  const [isEditing, setIsEditing] = useState(false)
  const [selectedItem, setSelectedItem] = useState<BookDrop | null>(null)

  // Fetch book drops
  const fetchBookDrops = useCallback(async (token: string) => {
    setIsLoading(true)
    try {
      const status = bookDropFilter === "all" ? undefined : bookDropFilter
      const drops = await listBookDrops(token, { status })
      setBookDrops(drops)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load book drops")
    } finally {
      setIsLoading(false)
    }
  }, [bookDropFilter])

  // Save book drop
  const handleSaveBookDrop = useCallback(async (token: string) => {
    if (!bookDropForm.name.trim() || !bookDropForm.code.trim()) {
      toast.error("Name and code are required")
      return false
    }
    setIsSaving(true)
    try {
      if (isEditing && selectedItem) {
        await updateBookDrop(token, selectedItem.id, {
          ...bookDropForm,
          status: bookDropForm.status,
        })
        toast.success("Book drop updated successfully")
      } else {
        await createBookDrop(token, bookDropForm)
        toast.success("Book drop created successfully")
      }
      resetForm()
      await fetchBookDrops(token)
      return true
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save book drop")
      return false
    } finally {
      setIsSaving(false)
    }
  }, [isEditing, selectedItem, bookDropForm, fetchBookDrops])

  // Delete book drop
  const handleDeleteBookDrop = useCallback(async (token: string, bookDrop: BookDrop) => {
    setIsDeleting(true)
    try {
      await deleteBookDrop(token, bookDrop.id)
      toast.success("Book drop deleted successfully")
      await fetchBookDrops(token)
      return true
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete book drop")
      return false
    } finally {
      setIsDeleting(false)
    }
  }, [fetchBookDrops])

  // Reset form
  const resetForm = useCallback(() => {
    setBookDropForm(defaultFormState)
    setIsEditing(false)
    setSelectedItem(null)
  }, [])

  // Open edit mode
  const openEditBookDrop = useCallback((bookDrop: BookDrop) => {
    setBookDropForm({
      name: bookDrop.name,
      code: bookDrop.code,
      branch_location: bookDrop.branch_location,
      description: bookDrop.description || "",
      physical_location: bookDrop.physical_location || "",
      backdate_mode: bookDrop.backdate_mode,
      backdate_fixed_time: bookDrop.backdate_fixed_time || "",
      backdate_hours: bookDrop.backdate_hours || undefined,
      backdate_days: bookDrop.backdate_days || undefined,
      processing_start_time: bookDrop.processing_start_time || "",
      processing_end_time: bookDrop.processing_end_time || "",
      exempt_overnight_fines: bookDrop.exempt_overnight_fines,
      max_backdate_hours: bookDrop.max_backdate_hours || undefined,
      status: bookDrop.status,
    })
    setSelectedItem(bookDrop)
    setIsEditing(true)
  }, [])

  return {
    // State
    bookDrops,
    bookDropFilter,
    isLoading,
    isSaving,
    isDeleting,
    bookDropForm,
    isEditing,
    selectedItem,
    // State setters
    setBookDropFilter,
    setBookDropForm,
    setSelectedItem,
    // Handlers
    fetchBookDrops,
    handleSaveBookDrop,
    handleDeleteBookDrop,
    resetForm,
    openEditBookDrop,
  }
}
