import {ordens, osForaDoPrazo} from "@/lib/agnis/osForaDoPrazo";    

export async function GET() {
    return Response.json({ ordens, atrasadas: osForaDoPrazo(ordens) });
}