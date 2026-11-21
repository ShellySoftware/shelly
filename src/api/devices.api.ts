import { mocked } from "@/api/mock.api";
import { BluetoothDevice, Devices, FoundDevice } from "@/interfaces/devices.interface";
import { devicePairMock, devicesMock, devicesScanMock } from "@/mock/devices.mock";

export const devicesApi = {
	get: (): Promise<Devices> => mocked(() => devicesMock()),
	setPower: (isPowered: boolean): Promise<boolean> => mocked(() => isPowered, 700),
	scan: (): Promise<FoundDevice[]> => mocked(() => devicesScanMock(), 2500),
	pair: (address: string, name: string): Promise<BluetoothDevice> => mocked(() => devicePairMock(address, name), 1500),
	setConnected: (_address: string, isConnected: boolean): Promise<boolean> => mocked(() => isConnected, 900),
	forget: (_address: string): Promise<void> => mocked(() => undefined, 700)
}