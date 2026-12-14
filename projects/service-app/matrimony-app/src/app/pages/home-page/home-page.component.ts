import { Component, OnInit, inject, signal } from '@angular/core';
import { AuthService } from 'a-common-lib';
import { MARITAL_STATUS_OPTIONS, ProfileDoc } from '../../models/profile';
import { ProfilesService } from '../../services/profiles';
import { thumbUrl } from '../../utils/thumb-url';

type ProfileCard = ProfileDoc & { id: string };

@Component({
  selector: 'app-home-page',
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly profiles = inject(ProfilesService);

  protected readonly list = signal<ProfileCard[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly thumb = thumbUrl;

  async ngOnInit() {
    const uid = this.auth.auth.currentUser?.uid ?? '';
    try {
      this.list.set(await this.profiles.listVisible(uid));
    } catch (e) {
      this.error.set((e as { code?: string })?.code ?? String(e));
    } finally {
      this.loading.set(false);
    }
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }

  protected marital(value: ProfileDoc['maritalStatus']): string {
    return MARITAL_STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value;
  }
}
