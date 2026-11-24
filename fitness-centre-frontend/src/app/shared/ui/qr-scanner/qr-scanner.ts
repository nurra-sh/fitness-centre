import { Component, effect, ElementRef, model, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BrowserCodeReader, BrowserQRCodeReader, IScannerControls } from '@zxing/browser';
import { DialogModule } from 'primeng/dialog';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';

const CAMERA_KEY = 'qrCameraId'; // выбранная камера запоминается в браузере

function readSavedCamera(): string | null {
  try {
    return localStorage.getItem(CAMERA_KEY);
  } catch {
    return null;
  }
}

function saveCamera(deviceId: string | null) {
  try {
    if (deviceId) {
      localStorage.setItem(CAMERA_KEY, deviceId);
    } else {
      localStorage.removeItem(CAMERA_KEY);
    }
  } catch {
    // браузер не даёт сохранить: просто не запоминаем
  }
}

/** Понятный текст вместо технической ошибки браузера */
function cameraError(error: unknown): string {
  switch ((error as { name?: string })?.name) {
    case 'NotAllowedError':
      return 'Нет доступа к камере. Разрешите камеру в браузере (значок слева от адреса) и откройте окно снова.';
    case 'NotFoundError':
      return 'Камера не найдена. Подключите веб-камеру или введите номер карты вручную.';
    case 'NotReadableError':
    case 'AbortError':
      return 'Камера занята или выключена. Закройте Zoom, Teams, Discord, приложение «Камера» и откройте окно снова.';
    default:
      return 'Не удалось включить камеру. Введите номер карты вручную.';
  }
}

/** Окно со сканером QR через веб-камеру. Отдаёт наружу текст из QR и закрывается */
@Component({
  selector: 'app-qr-scanner',
  imports: [FormsModule, DialogModule, MessageModule, SelectModule],
  templateUrl: './qr-scanner.html',
  styleUrl: './qr-scanner.scss',
})
export class QrScanner {
  readonly visible = model(false); // открыто ли окно: [(visible)] у родителя
  readonly scanned = output<string>();

  readonly cameras = signal<MediaDeviceInfo[]>([]);
  readonly cameraId = signal<string | null>(readSavedCamera()); // null = камера по умолчанию
  readonly problem = signal<string | null>(null);

  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  private readonly reader = new BrowserQRCodeReader();

  constructor() {
    // <video> есть только при открытом окне: появился — включаем камеру, исчез или сменили камеру — выключаем
    effect((onCleanup) => {
      const video = this.video()?.nativeElement;
      const deviceId = this.cameraId();
      if (!video) {
        return;
      }

      let controls: IScannerControls | undefined;
      let closed = false;
      this.start(video, deviceId).then((started) => {
        controls = started;
        if (closed) {
          controls?.stop(); // окно успели закрыть, пока камера включалась
        }
      });

      onCleanup(() => {
        closed = true;
        controls?.stop();
      });
    });
  }

  chooseCamera(deviceId: string) {
    saveCamera(deviceId);
    this.cameraId.set(deviceId);
  }

  private async start(video: HTMLVideoElement, deviceId: string | null): Promise<IScannerControls | undefined> {
    this.problem.set(null);
    try {
      // камера открывается один раз; колбэк вызывается на каждом кадре, result есть, когда QR найден
      const controls = await this.reader.decodeFromVideoDevice(deviceId ?? undefined, video, (result) => {
        if (result && this.visible()) {
          this.visible.set(false); // закрываем окно: камера выключится сама
          this.scanned.emit(result.getText());
        }
      });
      // после разрешения у камер появляются названия, показываем список
      this.cameras.set(await BrowserCodeReader.listVideoInputDevices());
      return controls;
    } catch (error) {
      if (deviceId) {
        // запомненной камеры больше нет: пробуем камеру по умолчанию
        saveCamera(null);
        this.cameraId.set(null);
      } else {
        this.problem.set(cameraError(error));
      }
      return undefined;
    }
  }
}