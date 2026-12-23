import { Injectable, computed, signal } from '@angular/core';
import { WEEK_TOPICS } from './week-topics';

/** The week shell's state, shared with the week page it loads: which week, its topics and the picked topic. */
@Injectable()
export class WeekViewService {
  readonly week = signal(1);
  readonly topics = computed(() => WEEK_TOPICS[this.week()] ?? []);
  readonly topicId = signal<string | null>(null);
  readonly topic = computed(() => {
    const topics = this.topics();
    return topics.find((t) => t.id === this.topicId()) ?? topics[0];
  });
  readonly topicIndex = computed(() => this.topics().indexOf(this.topic()!));
}
