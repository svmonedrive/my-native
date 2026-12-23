import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { findTopic } from '../../appsec-topics';

/** Content of a library topic that has no material yet. */
@Component({
  selector: 'app-coming-soon-topic',
  templateUrl: './coming-soon-topic.component.html',
})
export class ComingSoonTopicComponent {
  private readonly topicId: string = inject(ActivatedRoute).parent?.snapshot.data['topicId'];
  protected readonly topic = computed(() => findTopic(this.topicId));
}
