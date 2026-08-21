import "./load-env";
import { NestFactory } from "@nestjs/core";
import { WorkerModule } from "./worker.module";

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  // eslint-disable-next-line no-console
  console.log("AdsCenter worker started");
  await new Promise(() => {
    /* keep alive */
  });
  await app.close();
}

bootstrap();
