export const CPP_CODE_SNIPPET = `#include <iostream>
#include <vector>
#include <cstring>
#include <stdexcept>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <unistd.h>
#include <linux/if_packet.h>
#include <net/ethernet.h>
#include <netinet/ip.h>
#include <netinet/tcp.h>

// ==========================================
// 1. RAII Wrapper for Raw Socket
// ==========================================
// Interview Point: Demonstrates resource safety and exception handling.
// We avoid memory leaks or file descriptor leaks if exceptions occur.
class RawSocket {
    int sock_fd;
public:
    RawSocket() {
        // AF_PACKET: Low level packet interface directly from device driver
        // SOCK_RAW:  Bypass the kernel's network stack processing
        // htons(ETH_P_ALL): Capture all protocols (requires <arpa/inet.h>)
        sock_fd = socket(AF_PACKET, SOCK_RAW, htons(ETH_P_ALL));
        
        if (sock_fd < 0) {
            // In a real driver interview, discuss errno here.
            throw std::runtime_error("Failed to create raw socket. Are you root?");
        }
    }

    // Destructor ensures the file descriptor is closed when the object goes out of scope.
    ~RawSocket() {
        if (sock_fd >= 0) {
            close(sock_fd);
        }
    }

    // Prevent copying to avoid double-close issues
    RawSocket(const RawSocket&) = delete;
    RawSocket& operator=(const RawSocket&) = delete;

    int get() const { return sock_fd; }
};

// ==========================================
// 2. Parser Logic
// ==========================================
// Interview Point: Demonstrates pointer arithmetic and manual memory interpretation.
// We cast raw byte pointers to protocol structs.
void process_packet(unsigned char* buffer, int size) {
    // A. Ethernet Header
    struct ethhdr* eth = reinterpret_cast<struct ethhdr*>(buffer);

    // Only look for IP packets (ETH_P_IP is 0x0800)
    // ntohs: Network to Host Short (Big Endian to Little Endian)
    if (ntohs(eth->h_proto) != ETH_P_IP) {
        return; 
    }

    // B. IP Header
    // Offset by sizeof(ethhdr) to get to the IP payload
    struct iphdr* ip = reinterpret_cast<struct iphdr*>(buffer + sizeof(struct ethhdr));
    
    // Calculate IP header length (ihl is in 32-bit words, so * 4 for bytes)
    unsigned short ip_head_len = ip->ihl * 4;

    // C. TCP Header
    // Only process TCP (Protocol 6)
    if (ip->protocol == IPPROTO_TCP) {
        struct tcphdr* tcp = reinterpret_cast<struct tcphdr*>(
            buffer + sizeof(struct ethhdr) + ip_head_len
        );

        // D. Data Extraction
        // Convert IPs to string
        struct in_addr src_addr, dest_addr;
        src_addr.s_addr = ip->saddr;
        dest_addr.s_addr = ip->daddr;

        std::cout << "[TCP] " 
                  << inet_ntoa(src_addr) << ":" << ntohs(tcp->source) 
                  << " -> " 
                  << inet_ntoa(dest_addr) << ":" << ntohs(tcp->dest)
                  << " | Flags: ";
        
        if (tcp->syn) std::cout << "SYN ";
        if (tcp->ack) std::cout << "ACK ";
        if (tcp->fin) std::cout << "FIN ";
        if (tcp->rst) std::cout << "RST ";
        if (tcp->psh) std::cout << "PSH ";
        
        std::cout << std::endl;
    }
}

// ==========================================
// 3. Main Loop
// ==========================================
int main() {
    try {
        RawSocket socket_wrapper;
        int raw_sock = socket_wrapper.get();
        
        // Buffer for incoming packets (MTU is usually 1500, 65536 covers everything)
        std::vector<unsigned char> buffer(65536);
        
        std::cout << "Starting High-Performance Packet Sniffer..." << std::endl;

        while (true) {
            struct sockaddr saddr;
            socklen_t saddr_size = sizeof(saddr);

            // recvfrom blocks until a packet arrives
            int data_size = recvfrom(raw_sock, buffer.data(), buffer.size(), 0, &saddr, &saddr_size);
            
            if (data_size < 0) {
                std::cerr << "Recvfrom error, skipping packet." << std::endl;
                continue;
            }

            process_packet(buffer.data(), data_size);
        }
    } catch (const std::exception& e) {
        std::cerr << "Error: " << e.what() << std::endl;
        return 1;
    }

    return 0;
}`;
