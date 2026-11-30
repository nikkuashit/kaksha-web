/**
 * Library API Service
 * Handles all library-related API calls
 */

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const apiClient = {
  get: (url: string, config?: { params?: Record<string, unknown> }) =>
    axios.get(`${API_BASE_URL}${url}`, { ...config, headers: getAuthHeaders() }),
  post: (url: string, data?: unknown) =>
    axios.post(`${API_BASE_URL}${url}`, data, { headers: getAuthHeaders() }),
  patch: (url: string, data?: unknown) =>
    axios.patch(`${API_BASE_URL}${url}`, data, { headers: getAuthHeaders() }),
  delete: (url: string) =>
    axios.delete(`${API_BASE_URL}${url}`, { headers: getAuthHeaders() }),
};

export interface BookCategory {
  id: string;
  organization: string;
  school: string;
  name: string;
  description: string;
  book_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Book {
  id: string;
  organization: string;
  school: string;
  category: string;
  category_name: string;
  title: string;
  author: string;
  isbn: string;
  publisher: string;
  publication_year: number | null;
  edition: string;
  language: string;
  total_pages: number | null;
  description: string;
  cover_image: string | null;
  total_copies: number;
  available_copies: number;
  issued_count: number;
  reservation_count: number;
  copies: BookCopy[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookCopy {
  id: string;
  organization: string;
  school: string;
  book: string;
  book_title: string;
  book_author: string;
  accession_number: string;
  status: "available" | "issued" | "lost" | "damaged" | "under_repair";
  condition: "excellent" | "good" | "fair" | "poor";
  current_borrower: {
    id: number;
    username: string;
    email: string;
  } | null;
  notes: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookIssue {
  id: string;
  organization: string;
  school: string;
  book_copy: string;
  book_title: string;
  book_author: string;
  accession_number: string;
  borrower: number;
  borrower_details: {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  issued_by: number | null;
  issued_by_details: {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
  } | null;
  issued_date: string;
  due_date: string;
  returned_date: string | null;
  returned_to: number | null;
  returned_to_details: {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
  } | null;
  fine_amount: string;
  fine_paid: boolean;
  fine_paid_date: string | null;
  is_overdue: boolean;
  overdue_days: number;
  notes: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookReservation {
  id: string;
  organization: string;
  school: string;
  book: string;
  book_title: string;
  book_author: string;
  book_available_copies: number;
  user: number;
  user_details: {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  reserved_date: string;
  status: "pending" | "available" | "fulfilled" | "cancelled" | "expired";
  notified_date: string | null;
  expiry_date: string | null;
  fulfilled_date: string | null;
  cancelled_date: string | null;
  notes: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LibraryStats {
  total_books: number;
  total_copies: number;
  available_copies: number;
  issued_copies: number;
  total_categories: number;
  active_issues: number;
  overdue_issues: number;
  pending_reservations: number;
  total_fines: string;
  unpaid_fines: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

class LibraryService {
  // Book Categories
  async getCategories(params?: {
    school?: string;
    is_active?: boolean;
    search?: string;
  }): Promise<PaginatedResponse<BookCategory>> {
    const response = await apiClient.get("/library/categories/", { params });
    return response.data;
  }

  async getCategory(id: string): Promise<BookCategory> {
    const response = await apiClient.get(`/library/categories/${id}/`);
    return response.data;
  }

  async createCategory(data: Partial<BookCategory>): Promise<BookCategory> {
    const response = await apiClient.post("/library/categories/", data);
    return response.data;
  }

  async updateCategory(id: string, data: Partial<BookCategory>): Promise<BookCategory> {
    const response = await apiClient.patch(`/library/categories/${id}/`, data);
    return response.data;
  }

  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(`/library/categories/${id}/`);
  }

  // Books
  async getBooks(params?: {
    school?: string;
    category?: string;
    available_only?: boolean;
    search?: string;
    page?: number;
  }): Promise<PaginatedResponse<Book>> {
    const response = await apiClient.get("/library/books/", { params });
    return response.data;
  }

  async getBook(id: string): Promise<Book> {
    const response = await apiClient.get(`/library/books/${id}/`);
    return response.data;
  }

  async createBook(data: Partial<Book>): Promise<Book> {
    const response = await apiClient.post("/library/books/", data);
    return response.data;
  }

  async updateBook(id: string, data: Partial<Book>): Promise<Book> {
    const response = await apiClient.patch(`/library/books/${id}/`, data);
    return response.data;
  }

  async deleteBook(id: string): Promise<void> {
    await apiClient.delete(`/library/books/${id}/`);
  }

  async getAvailableCopies(bookId: string): Promise<BookCopy[]> {
    const response = await apiClient.get(`/library/books/${bookId}/available_copies/`);
    return response.data;
  }

  // Book Copies
  async getBookCopies(params?: {
    school?: string;
    book?: string;
    status?: string;
    search?: string;
  }): Promise<PaginatedResponse<BookCopy>> {
    const response = await apiClient.get("/library/book-copies/", { params });
    return response.data;
  }

  async getBookCopy(id: string): Promise<BookCopy> {
    const response = await apiClient.get(`/library/book-copies/${id}/`);
    return response.data;
  }

  async createBookCopy(data: Partial<BookCopy>): Promise<BookCopy> {
    const response = await apiClient.post("/library/book-copies/", data);
    return response.data;
  }

  async updateBookCopy(id: string, data: Partial<BookCopy>): Promise<BookCopy> {
    const response = await apiClient.patch(`/library/book-copies/${id}/`, data);
    return response.data;
  }

  async deleteBookCopy(id: string): Promise<void> {
    await apiClient.delete(`/library/book-copies/${id}/`);
  }

  // Book Issues
  async getIssues(params?: {
    school?: string;
    borrower?: number;
    issue_status?: "active" | "returned";
    overdue?: boolean;
    search?: string;
    page?: number;
  }): Promise<PaginatedResponse<BookIssue>> {
    const response = await apiClient.get("/library/issues/", { params });
    return response.data;
  }

  async getIssue(id: string): Promise<BookIssue> {
    const response = await apiClient.get(`/library/issues/${id}/`);
    return response.data;
  }

  async issueBook(data: {
    book_copy_id: string;
    borrower_id: number;
    days_to_issue?: number;
    notes?: string;
  }): Promise<BookIssue> {
    const response = await apiClient.post("/library/issues/issue_book/", data);
    return response.data;
  }

  async returnBook(id: string, data?: {
    returned_date?: string;
    fine_paid?: boolean;
    notes?: string;
  }): Promise<BookIssue> {
    const response = await apiClient.post(`/library/issues/${id}/return_book/`, data || {});
    return response.data;
  }

  async getMyIssues(params?: {
    issue_status?: "active" | "returned";
  }): Promise<BookIssue[]> {
    const response = await apiClient.get("/library/issues/my_issues/", { params });
    return response.data;
  }

  async getOverdueList(params?: {
    school?: string;
  }): Promise<BookIssue[]> {
    const response = await apiClient.get("/library/issues/overdue_list/", { params });
    return response.data;
  }

  // Book Reservations
  async getReservations(params?: {
    school?: string;
    status?: string;
    user?: number;
    search?: string;
  }): Promise<PaginatedResponse<BookReservation>> {
    const response = await apiClient.get("/library/reservations/", { params });
    return response.data;
  }

  async getReservation(id: string): Promise<BookReservation> {
    const response = await apiClient.get(`/library/reservations/${id}/`);
    return response.data;
  }

  async reserveBook(book_id: string): Promise<BookReservation> {
    const response = await apiClient.post("/library/reservations/reserve_book/", { book_id });
    return response.data;
  }

  async cancelReservation(id: string): Promise<BookReservation> {
    const response = await apiClient.post(`/library/reservations/${id}/cancel_reservation/`);
    return response.data;
  }

  async getMyReservations(params?: {
    status?: string;
  }): Promise<BookReservation[]> {
    const response = await apiClient.get("/library/reservations/my_reservations/", { params });
    return response.data;
  }

  // Statistics and Reports
  async getDashboardStats(params?: {
    school?: string;
  }): Promise<LibraryStats> {
    const response = await apiClient.get("/library/stats/dashboard/", { params });
    return response.data;
  }

  async getCirculationReport(params?: {
    school?: string;
    days?: number;
  }): Promise<{
    total_issues: number;
    total_returns: number;
    active_issues: number;
    period_days: number;
  }> {
    const response = await apiClient.get("/library/stats/circulation_report/", { params });
    return response.data;
  }

  async getPopularBooks(params?: {
    school?: string;
    limit?: number;
  }): Promise<Array<{
    id: string;
    title: string;
    author: string;
    issue_count: number;
    available_copies: number;
  }>> {
    const response = await apiClient.get("/library/stats/popular_books/", { params });
    return response.data;
  }
}

export const libraryService = new LibraryService();
export default libraryService;
