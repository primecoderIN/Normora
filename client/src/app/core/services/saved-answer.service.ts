import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '@env/environment';
import { ApiResponse } from '@core/models/api-response.model';
import { downloadBlob } from '@core/utils/download.utils';

// ─── Domain models ─────────────────────────────────────────────────────────────

export interface CitationDto {
  documentId: string;
  documentChunkId: string;
  fileName: string;
  score: number;
  isOutdated: boolean;
}

export interface SavedAnswerDto {
  id: string;
  messageId: string;
  conversationId: string;
  content: string;
  citations: CitationDto[];
  savedAt: string;
}

export type ExportFormat = 'Markdown' | 'Pdf' | 'Docx';

@Injectable({ providedIn: 'root' })
export class SavedAnswerService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/saved-answers`;

  /** Returns all saved answers for the current user, newest first. */
  getSavedAnswers(limit = 50, offset = 0): Observable<SavedAnswerDto[]> {
    return this.http
      .get<ApiResponse<SavedAnswerDto[]>>(this.baseUrl, { params: { limit, offset } })
      .pipe(map(r => r.data));
  }

  /** Bookmarks an assistant message. Idempotent — returns the saved-answer ID. */
  saveAnswer(messageId: string): Observable<string> {
    return this.http
      .post<ApiResponse<string>>(this.baseUrl, { messageId })
      .pipe(map(r => r.data));
  }

  /** Removes a saved answer by the original message ID. Idempotent. */
  unsaveAnswer(messageId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${messageId}`);
  }

  /**
   * Exports a saved answer as a file download in the requested format.
   * Fetches the binary payload from the server and triggers an SSR-safe browser download.
   */
  exportAnswer(savedAnswerId: string, format: ExportFormat): Observable<void> {
    const extensionMap: Record<ExportFormat, string> = {
      Markdown: '.md',
      Pdf: '.pdf',
      Docx: '.docx',
    };

    return this.http
      .get(`${this.baseUrl}/${savedAnswerId}/export`, {
        params: { format },
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        tap(response => {
          if (!response.body) return;
          const today = new Date().toISOString().slice(0, 10);
          downloadBlob(response.body, `normora-answer-${today}${extensionMap[format]}`);
        }),
        map(() => void 0),
      );
  }
}
