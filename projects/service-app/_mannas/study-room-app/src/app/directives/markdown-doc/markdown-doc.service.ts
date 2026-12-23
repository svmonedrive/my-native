import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class MarkdownDocService {
  private readonly http = inject(HttpClient);

  getMarkdown(path: string): Observable<string> {
    return this.http.get(path, { responseType: 'text' });
  }
}
