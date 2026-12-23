import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class BookIndexService {
  private readonly http = inject(HttpClient);

  getBookIndex(path: string): Observable<string> {
    return this.http.get(path, { responseType: 'text' });
  }
}
