"use client"

import { Button } from "@/components/ui/button"
import { ChatRoomResponse } from "@/types/chat"
import { useState } from "react"
import { useAuthStore } from "@/providers/auth-store-providers"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { getMe } from "@/lib/api/user-account"
import { getChatRooms } from "@/lib/api/chat-rooms"
import { Spinner } from "@/components/ui/spinner"
import { Heart, Lock, User } from "lucide-react"
import ChatRoomCreate from "@/components/chat/ChatRoomCreate"
import { cn } from "cn"
import ChatRoomJoinDialog from "@/components/chat/ChatRoomJoinDialog"
import ChatRoomUI from "@/components/chat/ChatRoomUI"

export default function ChatPage() {
    const accessToken = useAuthStore(state => state.accessToken)

    // 가입에 성공해서 입장한 방
    const [ selectedRoom, setSelectedRoom] = useState<ChatRoomResponse | null>(null)


    const me = useQuery({
        queryKey: ["me"],
        queryFn: ({signal}) => {
            if (!accessToken) {
                throw new Error("로그인이 필요합니다.")
            }

            return getMe(accessToken, signal)
        },
        enabled: Boolean(accessToken),
        staleTime: 30_000,//30초        // 30_000 = 30 * 1000와 같다(30초)
        retry: false
    })

    const rooms = useQuery({
        queryKey: ["chat-rooms"],
        queryFn: ({signal}) => {
            if (!accessToken) {
                throw new Error("로그인이 필요합니다.")
            }

            return getChatRooms(accessToken, signal)
        },
        enabled: Boolean(accessToken),
        staleTime: 30_000,  // 30_000 = 30 * 1000와 같다(30초)
        retry: false
    })


    if (!accessToken) {
        return (
            <div>
                <p> 로그인 후 채팅에 참여할 수 있습니다. </p>
                <Link href={"/login"}>
                    <Button> 로그인으로 이동 </Button>
                </Link>

            </div>
        )
    }

    return (
        <div className="space-y-4">

            {/* 왼쪽: 채팅방 목록 */}
            <div className="
                fixed bottom-0 left-0 top-16 w-[260px] overflow-y-auto bg-white
                rounded-r-xl border p-4
            ">
                <div className="font-semibold text-xl"> 채팅방 </div>

                <ChatRoomCreate></ChatRoomCreate>

                <div className="pt-4">
                    {
                        rooms.isPending ? (
                            <div>
                                <Spinner></Spinner>
                            </div>
                            )   : rooms.isError ? (
                                <div>
                                    <Button onClick={() => rooms.refetch()} > 다시조회 </Button>
                                </div>
                            )   : (
                                <div className="space-y-3">
                                    {
                                        rooms.data.map((room) => (
                                            <div key={room.id} className={cn("border p-3 rounded-lg space-y-2", selectedRoom?.id === room.id && "border-blue-500 bg-blue-50")}>

                                                <div className="flex items-center gap-2">
                                                    <div className="font-semibold flex-1 min-w-0 truncate">
                                                        {room.name}
                                                    </div>
                                                    <div>
                                                        {
                                                            room.hasPassword && (
                                                                <div>
                                                                    <Lock size={14}></Lock>
                                                                </div>
                                                            )
                                                        }
                                                    </div>
                                                </div>

                                                <div className="mt-1 text-sm text-gray-500 line-clamp-2">
                                                    { room.description }
                                                </div>

                                                <div className="mt-2 flex justify-end gap-2">
                                                    <div className="flex items-center gap-1">
                                                        <User size={14}></User>
                                                        <div className="text-sm"> { room.memberCount } </div>
                                                    </div>

                                                    <div className="flex items-center gap-1">
                                                        <Heart size={14}></Heart>
                                                        <div className="text-sm"> { room.likeCount } </div>
                                                    </div>
                                                </div>

                                                <ChatRoomJoinDialog room={room} onJoined={(room) => {
                                                    setSelectedRoom(room)
                                                }} />

                                            </div>
                                        ))
                                    }
                                </div>
                            )
                        }
                    </div>
            </div>

            {
                !selectedRoom ? (
                    <div> 채팅방을 선택하세요. </div>
                ) : me.isPending ? (
                    <Spinner></Spinner>
                ) : me.isError ? (
                    <div> 내 정보를 불러오지 못 했습니다. </div>
                ) : (
                    <ChatRoomUI key={selectedRoom.id} room={selectedRoom} myId={me.data.id} accessToken={accessToken} />
                )
            }
        </div>
    )

}