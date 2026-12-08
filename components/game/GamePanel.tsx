"use client"

import { startGame } from "@/lib/api/game"
import { GameResponse } from "@/types/game"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Button } from "../ui/button"

type Props = {
    roomId: number
    myId: number
    accessToken: string
    game: GameResponse
}

export default function GamePanel({ roomId, myId, accessToken, game }: Props) {
    const queryClient = useQueryClient()
    const isDrawer = game.drawerId === myId

    const mutation = useMutation({
        mutationFn: () => startGame(accessToken, roomId),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["game", myId, roomId]    // 게임 시작 성공했다. 게임 상태를 다시 조회한다.
            })
        },
            onError: (error) => {
            alert("게임 시작 실패 : " + error.message)
        }
    })

    const finished = !game.playing && game.winnerNickname !== null

    if (!game.playing && game.winnerId !== null) {
        return (
            <div>
                <p className="text-lg font-bold"> {game.winnerNickname}님이 정답을 맞혔습니다! </p>
                <p> 정답 : {game.word} </p>
                <Button className="mt-2" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
                    {mutation.isPending ? "시작 중.." : "다음 문제 시작"}
                </Button>
            </div>
        )
    }

    return (
        <div className="space-y-3 rounded-lg border bg-white p-4">
            {
                !game.playing && (
                    <>
                        <p className="text-sm text-slate-700"> 게임을 시작한 사람이 출제가 됩니다. </p>
                        <Button disabled={mutation.isPending} onClick={()=> mutation.mutate()}>
                            Start Game
                        </Button>
                    </>
                )
            }

            {
                game.playing && isDrawer && (
                    <>
                        <p className="font-semibold"> 제시어: {game.word} </p>
                    </>
                )
            }

            <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
                        {mutation.isPending ? "시작 중.." : "다음 문제 시작"}
                    </Button>
        </div>
    )

}