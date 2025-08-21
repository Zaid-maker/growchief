import { CustomTransportStrategy, Server } from '@nestjs/microservices';
import { Queue, Worker } from 'bullmq';
import { ioRedis } from '@growchief/shared-backend/redis/redis.service';

const gracefulShutdown = async (worker: any, signal: any) => {
  console.log(`Received ${signal}, closing server...`);
  await worker.close();
  // Other asynchronous closings
  process.exit(0);
};

export class BullMqServer extends Server implements CustomTransportStrategy {
  queues: Map<string, Queue>;
  workers: Worker[] = [];

  /**
   * This method is triggered when you run "app.listen()".
   */
  listen(callback: () => void) {
    this.queues = [...this.messageHandlers.keys()].reduce((all, pattern) => {
      const queue = new Queue(pattern, { connection: ioRedis });
      all.set(pattern, queue);
      return all;
    }, new Map());

    this.workers = Array.from(this.messageHandlers).map(
      ([pattern, handler]) => {
        const worker = new Worker(
          pattern,
          async (job) => {
            const stream$ = this.transformToObservable(
              await handler(job.data, job),
            );

            this.send(stream$, (packet) => {
              if (packet.err) {
                return job.remove();
              }

              return true as any;
            });
          },
          {
            autorun: true,
            maxStalledCount: 0,
            lockDuration: 360000,
            connection: ioRedis,
            removeOnComplete: {
              count: 0,
            },
            removeOnFail: {
              count: 0,
            },
          },
        );

        process.on('SIGINT', () => gracefulShutdown(worker, 'SIGINT'));
        process.on('SIGTERM', () => gracefulShutdown(worker, 'SIGTERM'));

        return worker;
      },
    );

    callback();
  }

  /**
   * This method is triggered on application shutdown.
   */
  close() {
    this.workers.map((worker) => worker.close());
    this.queues.forEach((queue) => queue.close());
    return true;
  }

  on<EventKey, EventCallback>(event: EventKey, callback: EventCallback): any {}

  unwrap<T>(): T {
    return undefined as T;
  }
}
