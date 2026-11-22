import { bibliotecaEventBus, DOMAIN_EVENTS, Subject } from './Subject';
import { Observer } from './Observer';
import { notificationObserver, NotificationObserver } from './NotificationObserver';
import {
  traceabilityMonitorObserver,
  TraceabilityMonitorObserver,
} from './TraceabilityMonitorObserver';

// Suscripción inicial de los dos observadores concretos al Subject global
bibliotecaEventBus.subscribe(notificationObserver);
bibliotecaEventBus.subscribe(traceabilityMonitorObserver);

export {
  Subject,
  Observer,
  DOMAIN_EVENTS,
  bibliotecaEventBus,
  NotificationObserver,
  notificationObserver,
  TraceabilityMonitorObserver,
  traceabilityMonitorObserver,
};
