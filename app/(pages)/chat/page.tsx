"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChatResponse, ChatRoomResponse } from "@/types/chat"
import { useEffect, useState, useRef } from "react"
import { Client } from "@stomp/stompjs"
import { useAuthStore } from "@/providers/auth-store-providers"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { getMe } from "@/lib/api/user-account"
import { ChatMessage } from "@/components/chat/chatMessage"
import { getChatRooms, joinChatRoom } from "@/lib/api/chat-rooms"
import { Spinner } from "@/components/ui/spinner"
import { Heart, Lock, User } from "lucide-react"
import ChatRoomCreate from "@/components/chat/ChatRoomCreate"
import { ApiError } from "@/lib/api/http"
import { cn } from "cn"
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"




export default function ChatPage() {
    const queryClient = useQueryClient()
    const accessToken = useAuthStore(state => state.accessToken)

    const messageListRef = useRef<HTMLDivElement>(null)

    const clientRef = useRef<Client | null>(null)
    const [ content, setContent] = useState("")
    const [ messages, setMessages] = useState<ChatResponse[]>([])

    // 가입에 성공해서 입장한 방
    const [ selectedRoom, setSelectedRoom] = useState<ChatRoomResponse | null>(null)

    // 비밀번호 입력하려는 방 (가입하려는 방). null이면 비밀번호 dialog 닫음.
    const [ passwordRoom, setPasswordRoom] = useState<ChatRoomResponse | null>(null)

    const [ password, setPassword] = useState<string>("")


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

    const joinMutation = useMutation({
        mutationFn: ({ room, password }: { room: ChatRoomResponse, password: string | null }) => {
            if (!accessToken) {
                throw new Error("로그인이 필요합니다.")
            }
            return joinChatRoom(accessToken, room.id, { password })
        },
        onSuccess: (_data, { room }) => {    // obj -> obj.room, obj.password
            // selectedRoom 값이 가입한 방으로 할당. 
            setSelectedRoom(room)

            // passwordRoom null (비밀번호 다이알로그 닫음)
            setPasswordRoom(null)

            // 초기화
            setPassword("")

            // 채팅방 목록 다시 그리기. (가입자 수 반영)
            queryClient.invalidateQueries({
                queryKey: ["chat-rooms"]
            })
        },
        onError: (error, { room, password }) => {
            // 비밀번호가 틀려서 에러면 "비밀번호가 올라르지 않습니다."
            if (error instanceof ApiError && error.status === 403 && room.hasPassword) {
                setPasswordRoom(room)
                if (password !== null){
                alert("올바르지 않는 비밀번호 입니다.")
                }
                return
            }

            // 아니면 서버 에러 출력
            alert(error.message)
        }
    })

    const myId = me.data?.id

    useEffect(() => {
        const element = messageListRef.current

        if (!element) {
            return
        }

        element.scroll({
            top: element.scrollHeight,
            behavior: "smooth"
        })

    }, [messages, myId])

    useEffect(() => {
        if (!accessToken) {
            return
        }

        const client = new Client({
            brokerURL: "ws://localhost:8080/ws-chat",
            connectHeaders: {
                Authorization : `Bearer ${accessToken}`
            },
            reconnectDelay: 0,  // 이번에는 일단 재연결 사용 않함.
            onConnect: () => {
                console.log('STOMP 연결')
                client.subscribe("/topic/chat", (message) => {
                    const data: ChatResponse = JSON.parse(message.body)

                    setMessages((prev) => [...prev, data])
                })
            },
            onStompError: (frame) => {
                console.error("SROMP 오류 : ", frame.headers["message"], frame.body)
            },
            onWebSocketError: (event) => {

            }
        }, )

        clientRef.current = client
        client.activate()

        return () => {
            clientRef.current = null
            void client.deactivate()
        }
    }, [ accessToken ])

    function sendMessage() {
        const client = clientRef.current
        const message = content.trim()

        if (!client?.connected) {
            alert("채팅 서버 연결이 되지 않았습니다.")
            return
        }

        client.publish({
            destination: "/app/chat.send",
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify({
                content: message
            })
        })

        setContent("")
    }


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

            <Dialog open={passwordRoom !== null}
                onOpenChange={(open) => {
                    if (!open && !joinMutation.isPending) {
                        setPasswordRoom(null)
                        setPassword("")
                    }
                }}
            >
                <DialogContent>
                    <form onSubmit={(event) => {
                        event.preventDefault()

                        if (!passwordRoom || !password || joinMutation.isPending) {
                            return
                        }

                        joinMutation.mutate({room: passwordRoom, password : password})
                    }}>
                        <DialogHeader>
                        <DialogTitle> { passwordRoom?.name } </DialogTitle>
                        </DialogHeader>
                        <div>
                            <label htmlFor="join-password"> 비밀번호 </label>
                            <Input id="join-password" type="password" value={password} onChange={e => setPassword(e.target.value)} maxLength={64} required/>
                        </div>

                        <DialogFooter>
                            <DialogClose render={<Button></Button>}> 취소 </DialogClose>
                            <Button type="submit" disabled={joinMutation.isPending || !password}>입장</Button>
                        </DialogFooter>

                    </form>
                </DialogContent>

            </Dialog>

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
                                        rooms.data.map((room, i) => (
                                            <div key={i} className={cn("border p-3 rounded-lg space-y-2", selectedRoom?.id === room.id && "border-blue-500 bg-blue-50")}
                                                onClick={() => {
                                                    setPassword("")

                                                    joinMutation.mutate({room, password: null})
                                                }}
                                            >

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

                                            </div>
                                        ))
                                    }
                                </div>
                            )
                        }

                        
                    </div>
            </div>

            <div className="text-2xl font-bold">{selectedRoom && `${selectedRoom.id}번방`}</div>

            <div ref={messageListRef} className="h-[600px] space-y-4 overflow-y-auto rounded-lg border p-4 bg-blue-50">
    {
        messages.map((message, i) => (
            <ChatMessage key={i} message={message} isMine={message.userAccountId === myId}/>
        ))
    }
</div>

            <form className="flex gap-2"
                onSubmit={(event) => {
                    event.preventDefault()
                    sendMessage()
                }}
            >
                <Input
                value={content} placeholder="메세지를 입력하세요." maxLength={500}
                onChange={(event) => setContent(event.target.value)}
                ></Input>
                <Button type="submit" disabled={!content.trim()} > 전송 </Button>
            </form>
        </div>
    )

}