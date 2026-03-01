"use client";

import {
    GoogleMap,
    Marker,
    useJsApiLoader,
} from "@react-google-maps/api";
import { useCallback, useRef } from "react";

const containerStyle = {
    width: "100%",
    borderRadius: "0.75rem",
};

interface GoogleMapPickerProps {
    lat?: number;
    lng?: number;
    onPick?: (lat: number, lng: number) => void;
    readonly?: boolean;
    height?: string;
}

export default function GoogleMapPicker({
    lat = 14.5995,
    lng = 120.9842,
    onPick,
    readonly = false,
    height = "300px",
}: GoogleMapPickerProps) {
    const { isLoaded, loadError } = useJsApiLoader({
        googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
    });

    const mapRef = useRef<google.maps.Map | null>(null);

    const onLoad = useCallback((map: google.maps.Map) => {
        mapRef.current = map;
    }, []);

    const onUnmount = useCallback(() => {
        mapRef.current = null;
    }, []);

    const handleClick = useCallback(
        (e: google.maps.MapMouseEvent) => {
            if (readonly || !onPick) return;
            const lat = e.latLng?.lat();
            const lng = e.latLng?.lng();
            if (lat !== undefined && lng !== undefined) {
                onPick(lat, lng);
            }
        },
        [readonly, onPick]
    );

    if (loadError) {
        return (
            <div
                className="rounded-xl bg-destructive/10 border border-destructive/30 flex items-center justify-center text-destructive text-sm"
                style={{ height }}
            >
                Failed to load Google Maps. Check your API key.
            </div>
        );
    }

    if (!isLoaded) {
        return (
            <div
                className="rounded-xl bg-muted flex items-center justify-center text-muted-foreground text-sm animate-pulse"
                style={{ height }}
            >
                Loading map…
            </div>
        );
    }

    return (
        <GoogleMap
            mapContainerStyle={{ ...containerStyle, height }}
            center={{ lat, lng }}
            zoom={15}
            onLoad={onLoad}
            onUnmount={onUnmount}
            onClick={handleClick}
            options={{
                disableDefaultUI: false,
                zoomControl: true,
                mapTypeControl: false,
                streetViewControl: false,
                fullscreenControl: false,
                styles: [
                    // Dark mode map style that matches Shadcn dark theme
                    { elementType: "geometry", stylers: [{ color: "#1d2127" }] },
                    { elementType: "labels.text.stroke", stylers: [{ color: "#1d2127" }] },
                    { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
                    {
                        featureType: "administrative.locality",
                        elementType: "labels.text.fill",
                        stylers: [{ color: "#d59563" }],
                    },
                    {
                        featureType: "poi",
                        elementType: "labels.text.fill",
                        stylers: [{ color: "#d59563" }],
                    },
                    {
                        featureType: "poi.park",
                        elementType: "geometry",
                        stylers: [{ color: "#263c3f" }],
                    },
                    {
                        featureType: "poi.park",
                        elementType: "labels.text.fill",
                        stylers: [{ color: "#6b9a76" }],
                    },
                    {
                        featureType: "road",
                        elementType: "geometry",
                        stylers: [{ color: "#38414e" }],
                    },
                    {
                        featureType: "road",
                        elementType: "geometry.stroke",
                        stylers: [{ color: "#212a37" }],
                    },
                    {
                        featureType: "road",
                        elementType: "labels.text.fill",
                        stylers: [{ color: "#9ca5b3" }],
                    },
                    {
                        featureType: "road.highway",
                        elementType: "geometry",
                        stylers: [{ color: "#746855" }],
                    },
                    {
                        featureType: "road.highway",
                        elementType: "geometry.stroke",
                        stylers: [{ color: "#1f2835" }],
                    },
                    {
                        featureType: "road.highway",
                        elementType: "labels.text.fill",
                        stylers: [{ color: "#f3d19c" }],
                    },
                    {
                        featureType: "transit",
                        elementType: "geometry",
                        stylers: [{ color: "#2f3948" }],
                    },
                    {
                        featureType: "transit.station",
                        elementType: "labels.text.fill",
                        stylers: [{ color: "#d59563" }],
                    },
                    {
                        featureType: "water",
                        elementType: "geometry",
                        stylers: [{ color: "#17263c" }],
                    },
                    {
                        featureType: "water",
                        elementType: "labels.text.fill",
                        stylers: [{ color: "#515c6d" }],
                    },
                    {
                        featureType: "water",
                        elementType: "labels.text.stroke",
                        stylers: [{ color: "#17263c" }],
                    },
                ],
            }}
        >
            {/* Marker at the selected position */}
            <Marker
                position={{ lat, lng }}
                draggable={!readonly}
                onDragEnd={(e) => {
                    if (!readonly && onPick) {
                        const newLat = e.latLng?.lat();
                        const newLng = e.latLng?.lng();
                        if (newLat !== undefined && newLng !== undefined) {
                            onPick(newLat, newLng);
                        }
                    }
                }}
            />
        </GoogleMap>
    );
}
