import { Route, Routes } from '@angular/router';
import { AppsecPageComponent } from './appsec-page.component';
import { APPSEC_TOPICS } from './appsec-topics';
import { TopicShellComponent } from './topic-shell';

/** Topics with their own material; every other topic shows the coming-soon content. */
const TOPIC_CONTENT: Record<string, Route['loadComponent']> = {
  xss: () => import('./topics/xss-topic').then((m) => m.XssTopicComponent),
  'dom-based': () => import('./topics/dom-based-topic').then((m) => m.DomBasedTopicComponent),
};

const comingSoon: Route['loadComponent'] = () =>
  import('./topics/coming-soon-topic').then((m) => m.ComingSoonTopicComponent);

/** /appsec-page (the library) and /appsec-page/<topic>-page for every topic; topicRoute() builds these paths. */
export const APPSEC_ROUTES: Routes = [
  { path: 'appsec-page', component: AppsecPageComponent },
  ...APPSEC_TOPICS.map(
    (topic): Route => ({
      path: `appsec-page/${topic.id}-page`,
      component: TopicShellComponent,
      data: { topicId: topic.id },
      children: [{ path: '', loadComponent: TOPIC_CONTENT[topic.id] ?? comingSoon }],
    }),
  ),
];
